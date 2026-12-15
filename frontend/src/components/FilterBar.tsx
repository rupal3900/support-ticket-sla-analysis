import type { FilterOptions, Filters } from '../types'
import { EMPTY_FILTERS, isFiltered } from '../format'

interface Props {
  options: FilterOptions | null
  value: Filters
  onChange: (next: Filters) => void
}

const toggle = (list: string[], item: string) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item])

export function FilterBar({ options, value, onChange }: Props) {
  if (!options) return <div className="filter-bar skeleton" />

  const chips = (label: string, items: string[], selected: string[], key: 'channels' | 'priorities') => (
    <div className="filter">
      <span className="filter-label">{label}</span>
      <div className="chips">
        {items.map((i) => (
          <button key={i} className={`chip ${selected.includes(i) ? 'chip-on' : ''}`} aria-pressed={selected.includes(i)}
            onClick={() => onChange({ ...value, [key]: toggle(selected, i) })}>
            {i}
          </button>
        ))}
      </div>
    </div>
  )

  return (
    <div className="filter-bar" role="toolbar" aria-label="Dashboard filters">
      {chips('Channel', options.channels, value.channels, 'channels')}
      {chips('Priority', options.priorities, value.priorities, 'priorities')}

      <label className="filter">
        <span className="filter-label">Support line</span>
        <select value={value.agentGroup ?? ''} onChange={(e) => onChange({ ...value, agentGroup: e.target.value || null, agent: null })}>
          <option value="">Both lines</option>
          {options.agent_groups.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
      </label>

      <label className="filter">
        <span className="filter-label">Agent</span>
        <select value={value.agent ?? ''} onChange={(e) => onChange({ ...value, agent: e.target.value || null })}>
          <option value="">All agents</option>
          {options.agents.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </label>

      <label className="filter">
        <span className="filter-label">Topic</span>
        <select value={value.topic ?? ''} onChange={(e) => onChange({ ...value, topic: e.target.value || null })}>
          <option value="">All topics</option>
          {options.topics.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </label>

      <button className="reset" onClick={() => onChange(EMPTY_FILTERS)} disabled={!isFiltered(value)}>
        Reset filters
      </button>
    </div>
  )
}
