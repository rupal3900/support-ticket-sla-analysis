# IT Support Ticket SLA Analysis

**How often does the support team miss its SLAs, what drives the misses, and what should change?**

Analysis of 2,330 support tickets created in 2023: data cleaning and statistical testing in Python, business questions in PostgreSQL, a breach-prediction model, and an interactive React + FastAPI dashboard.

![Dashboard](docs/dashboard_full.png)

## Key Findings

| # | Finding |
|---|---------|
| 1 | **12.1% of first responses and 19.1% of resolved tickets miss their SLA.** Median resolution time is 21.9 hours. |
| 2 | **SLA targets ignore priority.** Deadlines depend only on the channel (chat/phone: respond in 2 min; email: 60 min; chat resolve in 24 h, phone/email in 48 h). High-priority tickets get the same deadlines as Low, and aren't resolved faster (median 22.7 h vs 21.6 h). |
| 3 | **Phone misses its 2-minute response target 24.2% of the time**, chat 15.5%, email only 7.3%. |
| 4 | **Resolution breaches tripled during 2023**: from 8.6% for January tickets to about 28% for October–December, while tickets created per month stayed flat (159–224). Month is the strongest factor (chi-square p < 0.001). |
| 5 | **418 tickets (17.9%) were never resolved.** 58% of them are over 180 days old, and 68 are High priority. |
| 6 | **Agent, topic, priority, product and country differences are not statistically significant.** The problem is team-wide, not one person or topic. |
| 7 | **SLA breaches don't lower survey scores** (3.60 breached vs 3.49 within SLA, Mann-Whitney p = 0.34). |
| 8 | **Breaches can't be predicted from ticket type** at creation (ROC-AUC 0.51); adding the month lifts it to 0.60, confirming the cause is *when*, not *what*. |

## Recommendations

1. **Link SLA targets to priority** (e.g. High: 4-hour resolution) and route High-priority tickets first.
2. **Find out what changed from mid-2023** (staffing, process, tools): breaches rose with no rise in volume.
3. **Clear the backlog and add an ageing alert:** review the 418 unresolved tickets, starting with the 68 High-priority ones, and flag any ticket open more than 7 days.
4. **Fix phone first response:** add an automatic acknowledgement, or set a realistic target.
5. **Fix data capture:** placeholder values, out-of-order timestamps and SLA labels that disagree with the times.

## Data Quality Checks

| Issue | Tickets | Action |
|---|---:|---|
| SLA label disagrees with the timestamps | 14 | Recalculated all SLA status from timestamps |
| "Agent interactions" = 60 (all other values 1–10, only on chat) | 45 | Treated as a placeholder; set to missing |
| Closed before resolved | 42 | Flagged |
| Resolved before the first response | 18 | Flagged |
| No first response recorded | 18 | Excluded from first-response metrics |
| First response *before* the ticket was created | 2 | Impossible; excluded from first-response metrics |
| Topic spelled two ways ("Pricing and Licensing") | 68 | Merged |

Resolution SLA is measured on **resolved tickets only**; the 418 unresolved tickets are analysed separately as a backlog.

## Tools

| Layer | Tools |
|-------|-------|
| Cleaning & analysis | Python, pandas, Matplotlib, Seaborn |
| Statistics & model | SciPy (chi-square, Mann-Whitney U), scikit-learn (logistic regression, ROC-AUC) |
| SQL | PostgreSQL: `PERCENTILE_CONT`, `FILTER`, `FIRST_VALUE`, rolling averages, `RANK`, `DENSE_RANK`, `PARTITION BY`, `UNION ALL` |
| Dashboard | FastAPI + Pydantic (6 endpoints), React 19 + TypeScript + Recharts |

## Project Structure

```
support-ticket-sla-analysis/
├── data/
│   ├── raw/technical_support_dataset.zip     # original (2,330 tickets x 22 columns)
│   └── clean/tickets_clean.csv               # cleaned + SLA recalculated + quality flags
├── notebooks/01_clean_and_analyse.ipynb       # cleaning, 6 charts, statistical tests, model
├── charts/                                   # PNG charts
├── sql/
│   ├── 01_create_table.sql
│   └── 02_analysis.sql                       # 10 business questions + 3 bonus, with findings
├── backend/main.py                           # FastAPI
├── frontend/                                 # React + TypeScript dashboard
└── docs/                                     # dashboard screenshots
```

## Charts

| | |
|---|---|
| ![](charts/03_resolution_breach_by_month.png) | ![](charts/01_first_response_breach_by_channel.png) |
| ![](charts/02_resolution_time_by_priority.png) | ![](charts/06_unresolved_backlog_by_month.png) |
| ![](charts/04_breach_by_agent.png) | ![](charts/05_survey_by_sla.png) |

## How to Run

### 1. Prerequisites

| Tool | Version | Needed for |
|------|---------|-----------|
| [Python](https://www.python.org/downloads/) | 3.10 or newer | Notebook and API |
| [Node.js](https://nodejs.org/) | 20 or newer | React dashboard |
| [PostgreSQL](https://www.postgresql.org/download/) | 14 or newer (optional) | SQL analysis only |
| Git | any | Cloning the repo |

Check them with `python --version`, `node --version` and `psql --version`.

### 2. Get the code

```bash
git clone https://github.com/rupal3900/support-ticket-sla-analysis.git
cd support-ticket-sla-analysis
```

The dataset is already included: the raw file is `data/raw/technical_support_dataset.zip` (the notebook reads the zip directly, so you don't need to unzip it), and the cleaned file is `data/clean/tickets_clean.csv`.

### 3. Create a virtual environment and install Python packages

**Windows (PowerShell)**
```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt -r backend/requirements.txt
```

**macOS / Linux**
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt -r backend/requirements.txt
```

> On Windows, if PowerShell blocks the activate script, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, then try again.

### 4. Run the analysis notebook (optional, outputs are already included)

```bash
jupyter notebook notebooks/01_clean_and_analyse.ipynb
```

Choose **Kernel > Restart & Run All**. It rebuilds `data/clean/tickets_clean.csv` and all PNGs in `charts/`.

### 5. Run the SQL analysis (optional, needs PostgreSQL)

From the project folder:

```bash
createdb support_sla
psql -d support_sla -f sql/01_create_table.sql
psql -d support_sla -c "\copy tickets FROM 'data/clean/tickets_clean.csv' WITH (FORMAT csv, HEADER true)"
psql -d support_sla -f sql/02_analysis.sql
```

On Windows, add `-U postgres` to each command if it asks for a user (for example `createdb -U postgres support_sla`).

### 6. Start the dashboard

Use **two terminals**, both opened in the project folder, with the virtual environment active in the first.

**Terminal 1: API (FastAPI)**
```bash
cd backend
uvicorn main:app --reload
```
API docs: http://localhost:8000/docs

**Terminal 2: dashboard (React)**
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173. The dashboard forwards `/api` requests to port 8000, so keep the API running.

### Troubleshooting

| Problem | Fix |
|---------|-----|
| `uvicorn: command not found` | The virtual environment isn't active; repeat the activate step in step 3. |
| Dashboard shows "Failed to fetch" | Start the API in terminal 1 first. |
| Port 8000 or 5173 already in use | Close the other program, or run `uvicorn main:app --port 8001` and change the port in `frontend/vite.config.ts`. |
| `npm install` fails | Check `node --version` is 20 or newer. |

## Limitations

- One year of data and 2,330 tickets: monthly rates for small filtered groups are noisy.
- The dataset comes from a public data challenge; some values (e.g. the placeholder 60) suggest it may be partly generated.
- Survey scores exist only for closed tickets, so satisfaction for resolved-but-not-closed tickets is unknown.
- No staffing data, so the cause of the mid-year decline can't be confirmed here.

## Data Source

[Technical Support Dataset](https://www.kaggle.com/datasets/suvroo/technical-support-dataset) by suvroo on Kaggle. A copy is included in `data/raw/` so the project runs without a Kaggle account.
