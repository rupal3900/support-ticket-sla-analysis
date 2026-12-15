// Shapes of the JSON returned by the FastAPI backend (see backend/main.py)

export interface Summary {
  tickets: number
  fr_breach_pct: number | null
  res_breach_pct: number | null
  median_res_hours: number | null
  never_resolved: number
  never_resolved_pct: number
  high_priority_open: number
  avg_survey: number | null
}

export interface Group {
  label: string
  tickets: number
  resolved: number
  fr_breach_pct: number | null
  res_breach_pct: number | null
  median_res_hours: number | null
  never_resolved: number
  avg_survey: number | null
  fr_target_min: number | null
  res_target_h: number | null
}

export interface MonthPoint {
  month: string
  created: number
  fr_breach_pct: number | null
  res_breach_pct: number | null
  never_resolved: number
}

export interface AgeBucket {
  bucket: string
  open_tickets: number
  high_priority: number
}

export interface SurveyRow {
  score: number
  within_sla_pct: number
  breached_pct: number
}

export interface FilterOptions {
  channels: string[]
  priorities: string[]
  agent_groups: string[]
  agents: string[]
  topics: string[]
}

export interface Filters {
  channels: string[]
  priorities: string[]
  agentGroup: string | null
  agent: string | null
  topic: string | null
}

export type Dimension = 'channel' | 'priority' | 'topic' | 'agent' | 'agent_group' | 'product_group' | 'country' | 'created_weekday'
export type SortKey = 'natural' | 'res_breach_pct' | 'fr_breach_pct' | 'tickets' | 'never_resolved'
