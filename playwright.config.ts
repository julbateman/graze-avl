import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end tests run a real production build of the app against a mock
 * Supabase (e2e/support/mock-supabase.mjs) and a stubbed Mapbox style, so they
 * are deterministic and need no secrets.
 *
 * The app is built into .next-e2e with test env vars. Because NEXT_PUBLIC_*
 * values are inlined at build time, this must be a separate build from the
 * one you deploy.
 */

const APP_PORT = 3100
const MOCK_SUPABASE_PORT = 54329

// A syntactically valid but fake Mapbox token. Every Mapbox request is
// intercepted in the tests, so it is never sent anywhere real.
const FAKE_MAPBOX_TOKEN =
  'pk.' + Buffer.from(JSON.stringify({ u: 'e2e', a: 'test' })).toString('base64url') + '.e2e'

const testEnv = {
  NEXT_DIST_DIR: '.next-e2e',
  NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${MOCK_SUPABASE_PORT}`,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'e2e-anon-key',
  SUPABASE_SERVICE_ROLE_KEY: 'e2e-service-role-key',
  NEXT_PUBLIC_MAPBOX_TOKEN: FAKE_MAPBOX_TOKEN,
  NEXT_PUBLIC_APP_URL: `http://127.0.0.1:${APP_PORT}`,
  NEXT_TELEMETRY_DISABLED: '1',
}

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',

  use: {
    baseURL: `http://127.0.0.1:${APP_PORT}`,
    trace: 'retain-on-failure',
    timezoneId: 'America/New_York',
  },

  projects: [
    // The primary use case is a customer checking the map on their phone.
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } },
  ],

  webServer: [
    {
      command: `node e2e/support/mock-supabase.mjs ${MOCK_SUPABASE_PORT}`,
      url: `http://127.0.0.1:${MOCK_SUPABASE_PORT}/health`,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `npx next build && npx next start -p ${APP_PORT}`,
      url: `http://127.0.0.1:${APP_PORT}`,
      env: testEnv,
      timeout: 240_000,
      reuseExistingServer: false,
    },
  ],
})
