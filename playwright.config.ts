import { defineConfig, devices } from '@playwright/test'

const port = Number(process.env.PORT || 4300)
const baseURL = `http://localhost:${port}`
const ui = /tests[\\/]ui[\\/].*\.spec\.ts/

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // No retries: a test that passes only the second time has a problem worth fixing
  retries: 0,
  workers: process.env.CI ? 4 : undefined,
  reporter: process.env.CI ? [['blob'], ['list']] : [['html', { open: 'never' }], ['list']],
  use: { baseURL, actionTimeout: 5_000, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'api', testMatch: /tests[\\/]api[\\/].*\.spec\.ts/ },
    { name: 'chromium', testMatch: ui, use: devices['Desktop Chrome'] },
    { name: 'firefox', testMatch: ui, use: devices['Desktop Firefox'] },
    { name: 'webkit', testMatch: ui, use: devices['Desktop Safari'] },
    { name: 'mobile', testMatch: ui, use: devices['Pixel 7'] },
  ],
  webServer: {
    command: 'node shop/server.mjs',
    url: baseURL,
    env: { PORT: String(port), SHOP_BUG: process.env.SHOP_BUG ?? '' },
    reuseExistingServer: false,
  },
})
