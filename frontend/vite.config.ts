import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The dev server forwards /api requests to FastAPI on port 8000,
// so the React code can call relative URLs like /api/summary.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://127.0.0.1:8000' },
  },
})
