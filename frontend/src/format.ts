import type { Filters } from './types'

export const EMPTY_FILTERS: Filters = { channels: [], priorities: [], agentGroup: null, agent: null, topic: null }

export const isFiltered = (f: Filters) =>
  f.channels.length > 0 || f.priorities.length > 0 || f.agentGroup !== null || f.agent !== null || f.topic !== null

export const fmtInt = (n: number) => n.toLocaleString('en-US')
export const fmtPct = (n: number | null, digits = 1) => (n === null ? '–' : `${n.toFixed(digits)}%`)
export const fmtHours = (n: number | null) => (n === null ? '–' : `${n.toFixed(1)} h`)

// One neutral series colour, one alert colour for "worse than average", one muted colour for comparisons
export const COLORS = {
  base: '#1F3A5F',
  alert: '#C0392B',
  good: '#1E7B4F',
  muted: '#9DB4CF',
  ref: '#8A94A6',
  grid: '#E5E8EE',
  text: '#1C2430',
  textSoft: '#5B6577',
}
