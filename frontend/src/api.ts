import type { AgeBucket, Dimension, FilterOptions, Filters, Group, MonthPoint, SortKey, Summary, SurveyRow } from './types'

// Turn the selected filters into a query string, e.g. ?channel=Chat&priority=High&agent=Heather%20Urry
function toParams(f: Filters, extra: Record<string, string> = {}): string {
  const p = new URLSearchParams()
  f.channels.forEach((c) => p.append('channel', c))
  f.priorities.forEach((c) => p.append('priority', c))
  if (f.agentGroup) p.set('agent_group', f.agentGroup)
  if (f.agent) p.set('agent', f.agent)
  if (f.topic) p.set('topic', f.topic)
  Object.entries(extra).forEach(([k, v]) => p.set(k, v))
  const s = p.toString()
  return s ? `?${s}` : ''
}

async function get<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
  return res.json() as Promise<T>
}

export const api = {
  filters: (s?: AbortSignal) => get<FilterOptions>('/api/filters', s),
  summary: (f: Filters, s?: AbortSignal) => get<Summary>(`/api/summary${toParams(f)}`, s),
  breakdown: (dim: Dimension, f: Filters, sort: SortKey = 'natural', s?: AbortSignal) =>
    get<Group[]>(`/api/breakdown/${dim}${toParams(f, { sort })}`, s),
  monthly: (f: Filters, s?: AbortSignal) => get<MonthPoint[]>(`/api/monthly${toParams(f)}`, s),
  backlog: (f: Filters, s?: AbortSignal) => get<AgeBucket[]>(`/api/backlog${toParams(f)}`, s),
  survey: (f: Filters, s?: AbortSignal) => get<SurveyRow[]>(`/api/survey${toParams(f)}`, s),
}
