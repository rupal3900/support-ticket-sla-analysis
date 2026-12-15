# Support SLA Dashboard (React + TypeScript + Vite + Recharts)

Start the FastAPI backend first (`cd ../backend && uvicorn main:app --reload`), then:

```bash
npm install
npm run dev      # http://localhost:5173  (/api requests are proxied to http://127.0.0.1:8000)
npm run build    # production build in dist/
```

## Structure

```
src/
├── App.tsx                     # layout: filters, KPIs, 3 sections
├── api.ts                      # typed fetch functions for every endpoint
├── types.ts                    # TypeScript versions of the API response models
├── format.ts                   # number formatting, colours, empty filter state
├── hooks/useApi.ts             # loading / error state, cancels stale requests
└── components/
    ├── FilterBar.tsx           # channel + priority chips, support line / agent / topic selects
    ├── KpiRow.tsx              # 6 headline numbers
    ├── ChartCard.tsx           # shared card frame with loading / error / empty states
    ├── TrendCharts.tsx         # monthly breach % and tickets created (two charts, no dual axis)
    ├── GroupBarChart.tsx       # one metric per group (vertical or horizontal bars)
    ├── BacklogChart.tsx        # never-resolved tickets by age
    └── SurveyChart.tsx         # survey score distribution: within SLA vs breached
```
