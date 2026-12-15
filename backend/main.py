"""
IT Support Ticket SLA Analysis — FastAPI backend.

Loads data/clean/tickets_clean.csv (2,330 tickets) once at startup and serves
filtered aggregates to the React dashboard.

Run:  uvicorn main:app --reload          (from the backend/ folder)
Docs: http://localhost:8000/docs
"""
from pathlib import Path
from typing import Literal, Optional

import numpy as np
import pandas as pd
from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

DATA = Path(__file__).resolve().parent.parent / "data" / "clean" / "tickets_clean.csv"

ORDER = {
    "priority": ["High", "Medium", "Low"],
    "channel": ["Phone", "Chat", "Email"],
    "created_weekday": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
}
AGE_BUCKETS = ["0-30 days", "31-90 days", "91-180 days", "Over 180 days"]

df = pd.read_csv(DATA, parse_dates=["created_at", "resolved_at"])
df["age_bucket"] = pd.cut(df["open_age_days"], bins=[-1, 30, 90, 180, 10_000], labels=AGE_BUCKETS).astype(str)

app = FastAPI(title="Support SLA API", version="1.0.0",
              description="Aggregated SLA statistics for 2,330 support tickets created in 2023.")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
                   allow_methods=["GET"], allow_headers=["*"])


# ---------- Response models ----------
class Summary(BaseModel):
    tickets: int
    fr_breach_pct: Optional[float]
    res_breach_pct: Optional[float]
    median_res_hours: Optional[float]
    never_resolved: int
    never_resolved_pct: float
    high_priority_open: int
    avg_survey: Optional[float]


class Group(BaseModel):
    label: str
    tickets: int
    resolved: int
    fr_breach_pct: Optional[float]
    res_breach_pct: Optional[float]
    median_res_hours: Optional[float]
    never_resolved: int
    avg_survey: Optional[float]
    fr_target_min: Optional[int]
    res_target_h: Optional[int]


class MonthPoint(BaseModel):
    month: str
    created: int
    fr_breach_pct: Optional[float]
    res_breach_pct: Optional[float]
    never_resolved: int


class AgeBucket(BaseModel):
    bucket: str
    open_tickets: int
    high_priority: int


class SurveyRow(BaseModel):
    score: int
    within_sla_pct: float
    breached_pct: float


class FilterOptions(BaseModel):
    channels: list[str]
    priorities: list[str]
    agent_groups: list[str]
    agents: list[str]
    topics: list[str]


# ---------- Helpers ----------
def apply_filters(channel: Optional[list[str]], priority: Optional[list[str]], agent_group: Optional[str],
                  agent: Optional[str], topic: Optional[str]) -> pd.DataFrame:
    d = df
    if channel:
        d = d[d["channel"].isin(channel)]
    if priority:
        d = d[d["priority"].isin(priority)]
    if agent_group:
        d = d[d["agent_group"] == agent_group]
    if agent:
        d = d[d["agent"] == agent]
    if topic:
        d = d[d["topic"] == topic]
    return d


def pct(x) -> Optional[float]:
    return None if x is None or pd.isna(x) else round(float(x) * 100, 2)


def num(x, digits=2) -> Optional[float]:
    return None if x is None or pd.isna(x) else round(float(x), digits)


# ---------- Endpoints ----------
@app.get("/api/health")
def health():
    return {"status": "ok", "rows": len(df)}


@app.get("/api/filters", response_model=FilterOptions)
def filter_options():
    return FilterOptions(channels=ORDER["channel"], priorities=ORDER["priority"],
                         agent_groups=sorted(df["agent_group"].unique()), agents=sorted(df["agent"].unique()),
                         topics=sorted(df["topic"].unique()))


@app.get("/api/summary", response_model=Summary)
def summary(channel: Optional[list[str]] = Query(None), priority: Optional[list[str]] = Query(None),
            agent_group: Optional[str] = None, agent: Optional[str] = None, topic: Optional[str] = None):
    d = apply_filters(channel, priority, agent_group, agent, topic)
    unresolved = d[d["is_resolved"] == 0]
    return Summary(
        tickets=len(d), fr_breach_pct=pct(d["fr_breach"].mean()), res_breach_pct=pct(d["res_breach"].mean()),
        median_res_hours=num(d["res_hours"].median(), 1), never_resolved=len(unresolved),
        never_resolved_pct=pct(len(unresolved) / len(d)) if len(d) else 0,
        high_priority_open=int((unresolved["priority"] == "High").sum()), avg_survey=num(d["survey_score"].mean()),
    )


Dimension = Literal["channel", "priority", "topic", "agent", "agent_group", "product_group", "country", "created_weekday"]


@app.get("/api/breakdown/{dimension}", response_model=list[Group])
def breakdown(dimension: Dimension, channel: Optional[list[str]] = Query(None), priority: Optional[list[str]] = Query(None),
              agent_group: Optional[str] = None, agent: Optional[str] = None, topic: Optional[str] = None,
              sort: Literal["natural", "res_breach_pct", "fr_breach_pct", "tickets", "never_resolved"] = "natural"):
    d = apply_filters(channel, priority, agent_group, agent, topic)
    g = d.groupby(dimension).agg(
        tickets=("ticket_id", "size"), resolved=("is_resolved", "sum"), fr_breach_pct=("fr_breach", "mean"),
        res_breach_pct=("res_breach", "mean"), median_res_hours=("res_hours", "median"),
        never_resolved=("is_resolved", lambda s: int((s == 0).sum())), avg_survey=("survey_score", "mean"),
        fr_target_min=("fr_target_min", lambda s: int(s.iloc[0]) if s.nunique() == 1 else None),
        res_target_h=("res_target_h", lambda s: int(s.iloc[0]) if s.nunique() == 1 else None),
    ).reset_index()
    if sort == "natural" and dimension in ORDER:
        g[dimension] = pd.Categorical(g[dimension], categories=ORDER[dimension], ordered=True)
        g = g.sort_values(dimension)
    elif sort == "natural":
        g = g.sort_values(dimension)
    else:
        g = g.sort_values(sort, ascending=False)
    return [Group(label=str(r[dimension]), tickets=int(r["tickets"]), resolved=int(r["resolved"]),
                  fr_breach_pct=pct(r["fr_breach_pct"]), res_breach_pct=pct(r["res_breach_pct"]),
                  median_res_hours=num(r["median_res_hours"], 1), never_resolved=int(r["never_resolved"]),
                  avg_survey=num(r["avg_survey"]),
                  fr_target_min=None if pd.isna(r["fr_target_min"]) else int(r["fr_target_min"]),
                  res_target_h=None if pd.isna(r["res_target_h"]) else int(r["res_target_h"]))
            for r in g.to_dict("records")]


@app.get("/api/monthly", response_model=list[MonthPoint])
def monthly(channel: Optional[list[str]] = Query(None), priority: Optional[list[str]] = Query(None),
            agent_group: Optional[str] = None, agent: Optional[str] = None, topic: Optional[str] = None):
    d = apply_filters(channel, priority, agent_group, agent, topic)
    g = d.groupby("created_month").agg(created=("ticket_id", "size"), fr=("fr_breach", "mean"), res=("res_breach", "mean"),
                                       never=("is_resolved", lambda s: int((s == 0).sum())))
    g = g.reindex(sorted(df["created_month"].unique())).reset_index()     # keep all 12 months even if a filter empties one
    return [MonthPoint(month=r["created_month"], created=0 if pd.isna(r["created"]) else int(r["created"]),
                       fr_breach_pct=pct(r["fr"]), res_breach_pct=pct(r["res"]),
                       never_resolved=0 if pd.isna(r["never"]) else int(r["never"])) for r in g.to_dict("records")]


@app.get("/api/backlog", response_model=list[AgeBucket])
def backlog(channel: Optional[list[str]] = Query(None), priority: Optional[list[str]] = Query(None),
            agent_group: Optional[str] = None, agent: Optional[str] = None, topic: Optional[str] = None):
    """Never-resolved tickets by age at the data extract date."""
    d = apply_filters(channel, priority, agent_group, agent, topic)
    d = d[d["is_resolved"] == 0]
    out = []
    for b in AGE_BUCKETS:
        x = d[d["age_bucket"] == b]
        out.append(AgeBucket(bucket=b, open_tickets=len(x), high_priority=int((x["priority"] == "High").sum())))
    return out


@app.get("/api/survey", response_model=list[SurveyRow])
def survey(channel: Optional[list[str]] = Query(None), priority: Optional[list[str]] = Query(None),
           agent_group: Optional[str] = None, agent: Optional[str] = None, topic: Optional[str] = None):
    """Share of each survey score (1-5) for tickets resolved within SLA vs breached."""
    d = apply_filters(channel, priority, agent_group, agent, topic)
    d = d[d["survey_score"].notna()]
    out = []
    for s in range(1, 6):
        def share(mask):
            sub = d[mask]
            return round(float((sub["survey_score"] == s).mean() * 100), 2) if len(sub) else 0.0
        out.append(SurveyRow(score=s, within_sla_pct=share(d["res_breach"] == 0), breached_pct=share(d["res_breach"] == 1)))
    return out
