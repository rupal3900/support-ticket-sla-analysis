import { Bar, BarChart, CartesianGrid, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { AgeBucket } from '../types'
import { COLORS } from '../format'

/** Never-resolved tickets by age: all priorities vs. High priority only. */
export function BacklogChart({ data }: { data: AgeBucket[] }) {
  const tick = { fill: COLORS.textSoft, fontSize: 12 }
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 22, right: 8, bottom: 4, left: -8 }} barGap={2}>
        <CartesianGrid vertical={false} stroke={COLORS.grid} />
        <XAxis dataKey="bucket" tick={tick} tickLine={false} axisLine={{ stroke: COLORS.grid }} />
        <YAxis tick={tick} axisLine={false} tickLine={false} allowDecimals={false} />
        <Tooltip cursor={{ fill: 'rgba(31,58,95,0.06)' }} contentStyle={{ borderRadius: 8, fontSize: 12.5 }} />
        <Legend verticalAlign="top" align="right" iconType="square" wrapperStyle={{ fontSize: 12, top: -4 }} />
        <Bar isAnimationActive={false} name="All open tickets" dataKey="open_tickets" fill={COLORS.muted} radius={[4, 4, 0, 0]} maxBarSize={44}>
          <LabelList dataKey="open_tickets" position="top" fill={COLORS.text} fontSize={11} />
        </Bar>
        <Bar isAnimationActive={false} name="High priority" dataKey="high_priority" fill={COLORS.alert} radius={[4, 4, 0, 0]} maxBarSize={44}>
          <LabelList dataKey="high_priority" position="top" fill={COLORS.text} fontSize={11} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
