import { defineConfig, devices } from "@playwright/test";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;
const testDb = process.env.TEST_DATABASE_URL;
if (!testDb) throw new Error("TEST_DATABASE_URL is required for e2e");

// The app under test runs against the test database, catalog fixtures and the in-memory
// Ascent fake: no real charge and no real LZT purchase can happen from e2e.
const appEnv = {
  DATABASE_URL: testDb,
  LZT_USE_FIXTURES: "true",
  ASCENT_FAKE: "true",
  BETTER_AUTH_URL: baseURL,
  NEXT_PUBLIC_SITE_URL: baseURL,
};

export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: baseURL,
    timeout: 300_000,
    reuseExistingServer: false,
    env: { ...appEnv },
  },
});
