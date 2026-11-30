import { defineConfig, devices } from "@playwright/test";

/**
 * Smoke coverage for the public + redirect surfaces. The authenticated
 * signup -> create link -> redirect -> analytics flow needs live Supabase
 * credentials, so those cases are tagged and skipped unless E2E credentials are
 * provided; the always-on checks exercise pages that require no secrets.
 */
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000";
const hasLiveEnv = Boolean(process.env.PLAYWRIGHT_EMAIL);

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: "npm run build && npm run start",
        url: BASE_URL,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      },
  metadata: { hasLiveEnv },
});
