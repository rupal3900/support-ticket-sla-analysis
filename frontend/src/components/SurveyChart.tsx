import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { SurveyRow } from '../types'
import { COLORS, fmtPct } from '../format'

/** Share of each survey score for tickets resolved within SLA vs breached. */
export function SurveyChart({ data }: { data: SurveyRow[] }) {
  const tick = { fill: COLORS.textSoft, fontSize: 12 }
  const rows = data.map((r) => ({ ...r, label: `Score ${r.score}` }))
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={rows} margin={{ top: 22, right: 8, bottom: 4, left: -8 }} barGap={2}>
        <CartesianGrid vertical={false} stroke={COLORS.grid} />
        <XAxis dataKey="label" tick={tick} tickLine={false} axisLine={{ stroke: COLORS.grid }} />
        <YAxis tick={tick} tickFormatter={(v) => `${v}%`} axisLine={false} tickLine={false} />
        <Tooltip formatter={(v) => fmtPct(Number(v))} cursor={{ fill: 'rgba(31,58,95,0.06)' }} contentStyle={{ borderRadius: 8, fontSize: 12.5 }} />
        <Legend verticalAlign="top" align="right" iconType="square" wrapperStyle={{ fontSize: 12, top: -4 }} />
        <Bar isAnimationActive={false} name="Resolved within SLA" dataKey="within_sla_pct" fill={COLORS.base} radius={[4, 4, 0, 0]} maxBarSize={36} />
        <Bar isAnimationActive={false} name="SLA breached" dataKey="breached_pct" fill={COLORS.alert} radius={[4, 4, 0, 0]} maxBarSize={36} />
      </BarChart>
    </ResponsiveContainer>
  )
}
