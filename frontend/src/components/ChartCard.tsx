import type { ReactNode } from 'react'

interface Props {
  title: string
  subtitle?: string
  loading?: boolean
  error?: string | null
  empty?: boolean
  wide?: boolean
  children: ReactNode
}

// Frame shared by every chart: title, subtitle and loading / error / empty states
export function ChartCard({ title, subtitle, loading, error, empty, wide, children }: Props) {
  return (
    <section className={`card ${wide ? 'card-wide' : ''}`}>
      <header className="card-head">
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </header>
      <div className={`card-body ${loading ? 'is-loading' : ''}`}>
        {error ? (
          <div className="state state-error">Could not load data: {error}</div>
        ) : empty ? (
          <div className="state">No loans match these filters.</div>
        ) : (
          children
        )}
      </div>
    </section>
  )
}
