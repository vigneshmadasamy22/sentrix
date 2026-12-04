import { defineConfig } from '@playwright/test';

const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: isCI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://127.0.0.1:8000',
    channel: isCI ? undefined : 'msedge',
    headless: true,
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
  },
  webServer: isCI
    ? {
        command: 'python -m uvicorn app.main:app --host 127.0.0.1 --port 8000',
        cwd: '../backend',
        url: 'http://127.0.0.1:8000/health',
        timeout: 60_000,
        env: {
          LLM_PROVIDER: 'offline_test',
          LSG_DISABLE_WARMUP: '1',
        },
      }
    : undefined,
});
