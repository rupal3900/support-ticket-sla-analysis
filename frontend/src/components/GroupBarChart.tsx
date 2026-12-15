import { Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Group } from '../types'
import { COLORS, fmtHours, fmtInt, fmtPct } from '../format'

type Metric = 'res_breach_pct' | 'fr_breach_pct' | 'median_res_hours' | 'never_resolved'

interface Props {
  data: Group[]
  metric: Metric
  horizontal?: boolean
  height?: number
  /** Dashed reference line; bars above it turn red when highlight is on */
  reference?: number | null
  highlight?: boolean
  color?: string
  /** Optional extra text under each category label, e.g. the SLA target */
  labelSuffix?: (g: Group) => string
}

const isPct = (m: Metric) => m === 'res_breach_pct' || m === 'fr_breach_pct'
const fmtValue = (m: Metric, v: number) => (isPct(m) ? fmtPct(v) : m === 'median_res_hours' ? fmtHours(v) : fmtInt(v))

/** One bar per group for a single metric. Values sit at the bar end; details on hover. */
export function GroupBarChart({ data, metric, horizontal = false, height = 260, reference = null, highlight = false, color = COLORS.base, labelSuffix }: Props) {
  const tick = { fill: COLORS.textSoft, fontSize: 12 }
  const rows = data.map((d) => ({ ...d, display: labelSuffix ? `${d.label} ${labelSuffix(d)}` : d.label }))
  const fill = (v: number | null) => (highlight && reference !== null && v !== null && v > reference ? COLORS.alert : color)
  const axisFmt = (v: number) => (isPct(metric) ? `${v}%` : metric === 'median_res_hours' ? `${v}h` : `${v}`)
  const cells = rows.map((d) => <Cell key={d.label} fill={fill(d[metric])} />)
  const label = <LabelList dataKey={metric} position={horizontal ? 'right' : 'top'} formatter={(v) => fmtValue(metric, Number(v))} fill={COLORS.text} fontSize={11} />

  return (
    <ResponsiveContainer width="100%" height={height}>
      {horizontal ? (
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 52, bottom: 4, left: 8 }}>
          <CartesianGrid horizontal={false} stroke={COLORS.grid} />
          <XAxis type="number" tick={tick} tickFormatter={axisFmt} axisLine={false} tickLine={false} domain={[0, 'auto']} />
          <YAxis type="category" dataKey="display" width={160} tick={tick} axisLine={false} tickLine={false} />
          <Tooltip content={<GroupTooltip />} cursor={{ fill: 'rgba(31,58,95,0.06)' }} />
          {reference !== null && <ReferenceLine x={reference} stroke={COLORS.ref} strokeDasharray="4 4" />}
          <Bar isAnimationActive={false} dataKey={metric} radius={[0, 4, 4, 0]} maxBarSize={18}>{cells}{label}</Bar>
        </BarChart>
      ) : (
        <BarChart data={rows} margin={{ top: 22, right: 8, bottom: 4, left: 0 }}>
          <CartesianGrid vertical={false} stroke={COLORS.grid} />
          <XAxis dataKey="display" tick={tick} axisLine={{ stroke: COLORS.grid }} tickLine={false} interval={0} />
          <YAxis tick={tick} tickFormatter={axisFmt} axisLine={false} tickLine={false} width={48} domain={[0, 'auto']} />
          <Tooltip content={<GroupTooltip />} cursor={{ fill: 'rgba(31,58,95,0.06)' }} />
          {reference !== null && <ReferenceLine y={reference} stroke={COLORS.ref} strokeDasharray="4 4" />}
          <Bar isAnimationActive={false} dataKey={metric} radius={[4, 4, 0, 0]} maxBarSize={64}>{cells}{label}</Bar>
        </BarChart>
      )}
    </ResponsiveContainer>
  )
}

interface TooltipProps {
  active?: boolean
  payload?: { payload: Group }[]
}
function GroupTooltip({ active, payload }: TooltipProps) {
  if (!active || !payload?.length) return null
  const g = payload[0].payload
  return (
    <div className="tooltip">
      <strong>{g.label}</strong>
      <div>Tickets: {fmtInt(g.tickets)} ({fmtInt(g.resolved)} resolved)</div>
      <div>First response late: {fmtPct(g.fr_breach_pct)}</div>
      <div>Resolution late: {fmtPct(g.res_breach_pct)}</div>
      <div>Median resolution: {fmtHours(g.median_res_hours)}</div>
      <div>Never resolved: {fmtInt(g.never_resolved)}</div>
      {g.fr_target_min !== null && <div>SLA: respond in {g.fr_target_min} min, resolve in {g.res_target_h} h</div>}
    </div>
  )
}
