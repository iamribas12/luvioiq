import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:15179',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'go run ./cmd/server',
      cwd: '../api',
      url: 'http://localhost:18080/health',
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        PORT: '18080',
        APP_URL: 'http://localhost:15179',
        CORS_ORIGINS: 'http://localhost:15179',
        ...(process.env.DATABASE_URL ? { DATABASE_URL: process.env.DATABASE_URL } : {}),
        ...(process.env.REDIS_URL ? { REDIS_URL: process.env.REDIS_URL } : {}),
      },
    },
    {
      command: 'npm run dev -- --port 15179 --bypass-lock',
      url: 'http://localhost:15179',
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        API_PROXY_TARGET: 'http://localhost:18080',
      },
    },
  ],
});
