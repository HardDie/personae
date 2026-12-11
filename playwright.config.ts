import { defineConfig } from '@playwright/test'

// End-to-end tests run the production build in the locally installed Chrome
// (channel "chrome"), so no browser download is needed.
// Own port and always a fresh build: never test a stale preview server.
const port = 4174
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  // Real Chrome start-up hangs when too many launch at once; CI retries such hangs once.
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${port}/personae/`,
    channel: 'chrome',
    // The UI follows the browser language once Russian lands; tests read English.
    locale: 'en-US',
    viewport: { width: 390, height: 800 },
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npm run build && npx vite preview --port ${port} --strictPort`,
    url: `http://localhost:${port}/personae/`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
