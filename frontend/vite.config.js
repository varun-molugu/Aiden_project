import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The FastAPI backend runs at http://localhost:8000 with all routes under
// the /api/v1 prefix. We proxy /api -> backend in dev so the browser makes
// same-origin requests and we never hit CORS issues locally.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
})
