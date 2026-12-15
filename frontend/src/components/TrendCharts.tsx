import { Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { MonthPoint } from '../types'
import { COLORS, fmtInt, fmtPct } from '../format'

const shortMonth = (m: string) => new Date(`${m}-01T00:00:00`).toLocaleString('en-US', { month: 'short' })

/**
 * Resolution breach % and tickets created per month, as two charts side by side
 * (not one chart with two y-axes: the measures have different scales).
 */
export function TrendCharts({ data }: { data: MonthPoint[] }) {
  const tick = { fill: COLORS.textSoft, fontSize: 11 }
  const rows = data.map((d) => ({ ...d, m: shortMonth(d.month) }))
  return (
    <div className="pair">
      <div>
        <h3 className="mini-title">Resolution SLA breach % (by month created)</h3>
        <ResponsiveContainer width="100%" height={230}>
          <LineChart data={rows} margin={{ top: 18, right: 20, bottom: 4, left: -8 }}>
            <CartesianGrid vertical={false} stroke={COLORS.grid} />
            <XAxis dataKey="m" tick={tick} tickLine={false} axisLine={{ stroke: COLORS.grid }} padding={{ left: 12, right: 12 }} />
            <YAxis tick={tick} tickFormatter={(v) => `${v}%`} axisLine={false} tickLine={false} domain={[0, (max: number) => Math.max(40, Math.ceil(max / 10) * 10)]} />
            <Tooltip content={<MonthTooltip />} cursor={{ stroke: COLORS.ref, strokeDasharray: '3 3' }} />
            <Line isAnimationActive={false} type="linear" dataKey="res_breach_pct" stroke={COLORS.alert} strokeWidth={2} dot={{ r: 3, fill: COLORS.alert }} activeDot={{ r: 5 }}>
              <LabelList dataKey="res_breach_pct" position="top" formatter={(v) => (v === null || v === undefined ? '' : `${Math.round(Number(v))}%`)} fill={COLORS.text} fontSize={10} />
            </Line>
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div>
        <h3 className="mini-title">Tickets created per month</h3>
        <ResponsiveContainer width="100%" height={230}>
          <BarChart data={rows} margin={{ top: 18, right: 8, bottom: 4, left: -8 }}>
            <CartesianGrid vertical={false} stroke={COLORS.grid} />
            <XAxis dataKey="m" tick={tick} tickLine={false} axisLine={{ stroke: COLORS.grid }} />
            <YAxis tick={tick} axisLine={false} tickLine={false} />
            <Tooltip content={<MonthTooltip />} cursor={{ fill: 'rgba(31,58,95,0.06)' }} />
            <Bar isAnimationActive={false} dataKey="created" fill={COLORS.base} radius={[4, 4, 0, 0]} maxBarSize={36} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

interface TooltipProps {
  active?: boolean
  payload?: { payload: MonthPoint }[]
}
function MonthTooltip({ active, payload }: TooltipProps) {
  if (!active || !payload?.length) return null
  const m = payload[0].payload
  return (
    <div className="tooltip">
      <strong>{m.month}</strong>
      <div>Tickets created: {fmtInt(m.created)}</div>
      <div>Resolution late: {fmtPct(m.res_breach_pct)}</div>
      <div>First response late: {fmtPct(m.fr_breach_pct)}</div>
      <div>Never resolved: {fmtInt(m.never_resolved)}</div>
    </div>
  )
}
