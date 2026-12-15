import type { Summary } from '../types'
import { fmtHours, fmtInt, fmtPct } from '../format'

export function KpiRow({ s }: { s: Summary | null }) {
  if (!s) return <div className="kpi-row">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="kpi skeleton" />)}</div>

  return (
    <div className="kpi-row">
      <Kpi label="Tickets" value={fmtInt(s.tickets)} note="created in 2023" />
      <Kpi label="First response late" value={fmtPct(s.fr_breach_pct)} note="missed first-response SLA" tone="bad" />
      <Kpi label="Resolution late" value={fmtPct(s.res_breach_pct)} note="of resolved tickets" tone="bad" />
      <Kpi label="Median resolution" value={fmtHours(s.median_res_hours)} note="created to resolved" />
      <Kpi label="Never resolved" value={fmtInt(s.never_resolved)} note={`${fmtPct(s.never_resolved_pct)} · ${s.high_priority_open} High priority`} tone="bad" />
      <Kpi label="Avg survey score" value={s.avg_survey === null ? '–' : `${s.avg_survey.toFixed(2)} / 5`} note="closed tickets only" />
    </div>
  )
}

function Kpi({ label, value, note, tone }: { label: string; value: string; note: string; tone?: 'good' | 'bad' }) {
  return (
    <div className={`kpi ${tone ? `kpi-${tone}` : ''}`}>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-note">{note}</div>
    </div>
  )
}
