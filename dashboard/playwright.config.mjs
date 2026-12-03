import { defineConfig } from '@playwright/test'

const live = 'http://127.0.0.1:4175'
const demo = 'http://127.0.0.1:4176'
const channel = process.env.PLAYWRIGHT_CHANNEL

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL: live,
    channel,
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 4175 --strictPort',
      url: live,
      env: { VITE_API_BASE_URL: '/v1', VITE_DASHBOARD_DEMO: 'false' },
    },
    {
      command: 'npm run dev -- --mode demo --host 127.0.0.1 --port 4176 --strictPort',
      url: demo,
      env: { VITE_API_BASE_URL: '/v1', VITE_DASHBOARD_DEMO: 'true' },
    },
  ],
})
