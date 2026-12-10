import { defineConfig } from '@playwright/test'

// End-to-end tests run the production build in the locally installed Chrome
// (channel "chrome"), so no browser download is needed.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4173/personae/',
    channel: 'chrome',
    viewport: { width: 390, height: 800 },
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173/personae/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
