import { defineConfig, devices } from '@playwright/test';

/**
 * End to end tests for the Pomodoro Tracker UI.
 *
 * The spec in e2e/ stubs the backend at the network boundary with a small stateful fake (see
 * e2e/fixtures/api.ts), so the real React application, React Query, axios and the router all run
 * while Spring Boot and Postgres do not. That keeps the run fast and deterministic, and it is the
 * right split: the API's own behaviour - the 409s, the ownership checks, the SQL behind the
 * analytics - is covered by the REST Assured suite that runs against a real Postgres in the
 * backend module. What is worth testing here is what the *browser* does with those answers.
 */

const PORT = Number(process.env.E2E_PORT ?? 3000);
const BASE_URL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: './e2e',

  // A failing assertion is a bug, not a flake: no retries locally, one in CI to absorb a cold start.
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  forbidOnly: !!process.env.CI,

  // Generous rather than tight: vite compiles a route the first time it is asked for, so the first
  // navigation of a run is much slower than the rest.
  timeout: 45_000,
  expect: { timeout: 10_000 },

  reporter: process.env.CI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],

  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // Stops vite from opening a browser window of its own on every run.
    env: { E2E: '1' },
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
