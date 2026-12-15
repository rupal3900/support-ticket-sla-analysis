import { useState } from 'react'
import { api } from './api'
import { useApi } from './hooks/useApi'
import type { Filters } from './types'
import { COLORS, EMPTY_FILTERS, isFiltered } from './format'
import { BacklogChart } from './components/BacklogChart'
import { ChartCard } from './components/ChartCard'
import { FilterBar } from './components/FilterBar'
import { GroupBarChart } from './components/GroupBarChart'
import { KpiRow } from './components/KpiRow'
import { SurveyChart } from './components/SurveyChart'
import { TrendCharts } from './components/TrendCharts'

export default function App() {
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)
  const key = JSON.stringify(filters) // re-fetch whenever any filter changes

  const options = useApi((s) => api.filters(s), [])
  const summary = useApi((s) => api.summary(filters, s), [key])
  const monthly = useApi((s) => api.monthly(filters, s), [key])
  const byChannel = useApi((s) => api.breakdown('channel', filters, 'natural', s), [key])
  const byPriority = useApi((s) => api.breakdown('priority', filters, 'natural', s), [key])
  const byAgent = useApi((s) => api.breakdown('agent', filters, 'res_breach_pct', s), [key])
  const byTopic = useApi((s) => api.breakdown('topic', filters, 'res_breach_pct', s), [key])
  const backlog = useApi((s) => api.backlog(filters, s), [key])
  const survey = useApi((s) => api.survey(filters, s), [key])

  const empty = summary.data?.tickets === 0
  const filtered = isFiltered(filters)
  const note = (overall: string) => (filtered ? 'Showing your selection · small selections give noisy rates' : overall)
  const avgRes = summary.data && !empty ? summary.data.res_breach_pct : null
  const avgFr = summary.data && !empty ? summary.data.fr_breach_pct : null

  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">Technical support centre · 2,330 tickets · 2023</p>
        <h1>Support SLA Performance</h1>
        <p className="lede">
          Resolution SLA breaches tripled during 2023 while ticket volume stayed flat, and SLA targets ignore priority.
          Use the filters to check any channel, priority, support line, agent or topic.
        </p>
      </header>

      <FilterBar options={options.data} value={filters} onChange={setFilters} />
      {summary.error && <div className="banner-error">Cannot reach the API ({summary.error}). Is FastAPI running on port 8000?</div>}
      <KpiRow s={summary.data} />

      <h2 className="section">1 · SLA performance</h2>
      <main className="grid">
        <ChartCard wide title="Resolution breaches over the year" subtitle={note('Breaches rose from about 9% to 28% while tickets created stayed flat')}
          loading={monthly.loading} error={monthly.error} empty={empty}>
          <TrendCharts data={monthly.data ?? []} />
        </ChartCard>

        <ChartCard title="First response late, by channel" subtitle="Phone and chat must answer in 2 minutes, email in 60 · dashed line = average"
          loading={byChannel.loading} error={byChannel.error} empty={empty}>
          <GroupBarChart data={byChannel.data ?? []} metric="fr_breach_pct" reference={avgFr} highlight />
        </ChartCard>

        <ChartCard title="Median resolution time, by priority" subtitle={note('High-priority tickets are not resolved any faster: SLA targets ignore priority')}
          loading={byPriority.loading} error={byPriority.error} empty={empty}>
          <GroupBarChart data={byPriority.data ?? []} metric="median_res_hours" />
        </ChartCard>
      </main>

      <h2 className="section">2 · Agents and topics</h2>
      <main className="grid">
        <ChartCard title="Resolution late, by agent" subtitle={note('Differences are small and not statistically significant (chi-square p = 0.30)')}
          loading={byAgent.loading} error={byAgent.error} empty={empty}>
          <GroupBarChart data={byAgent.data ?? []} metric="res_breach_pct" horizontal height={300} reference={avgRes} />
        </ChartCard>

        <ChartCard title="Resolution late, by topic" subtitle={note('Also not significant (p = 0.47): the problem is team-wide')}
          loading={byTopic.loading} error={byTopic.error} empty={empty}>
          <GroupBarChart data={byTopic.data ?? []} metric="res_breach_pct" horizontal height={300} reference={avgRes} />
        </ChartCard>
      </main>

      <h2 className="section">3 · Backlog and customers</h2>
      <main className="grid">
        <ChartCard title="Never-resolved tickets, by age" subtitle="Most have been open for over 6 months, including High-priority ones"
          loading={backlog.loading} error={backlog.error} empty={empty}>
          <BacklogChart data={backlog.data ?? []} />
        </ChartCard>

        <ChartCard title="Survey scores: within SLA vs breached" subtitle={note("Almost the same: breaches don't lower satisfaction (Mann-Whitney p = 0.34)")}
          loading={survey.loading} error={survey.error} empty={empty}>
          <SurveyChart data={survey.data ?? []} />
        </ChartCard>

        <ChartCard wide title="Never-resolved tickets, by agent" subtitle="Every agent has tickets that were never resolved"
          loading={byAgent.loading} error={byAgent.error} empty={empty}>
          <GroupBarChart data={[...(byAgent.data ?? [])].sort((a, b) => b.never_resolved - a.never_resolved)} metric="never_resolved" height={240} color={COLORS.alert} />
        </ChartCard>
      </main>

      <footer className="page-foot">
        Data: Technical Support Dataset (Kaggle, suvroo), tickets created Jan–Dec 2023. SLA status is recalculated from timestamps.
        Resolution metrics use resolved tickets only; first-response metrics exclude 18 tickets with no response and 2 impossible
        timestamps. Statistical tests are in the notebook. Built with React, TypeScript, Recharts and FastAPI.
      </footer>
    </div>
  )
}
