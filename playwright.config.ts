import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://localhost:3100', trace: 'off' },
  webServer: {
    command: 'npx next dev -p 3100',
    url: 'http://localhost:3100',
    timeout: 300_000,
    reuseExistingServer: false,
    env: { PLANNER_DATA: 'fake' },
  },
})
