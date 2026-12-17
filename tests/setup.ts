import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

const testUrl = process.env.TEST_DATABASE_URL;
if (!testUrl) throw new Error("TEST_DATABASE_URL is required to run tests");
// Tests must never touch the dev database.
process.env.DATABASE_URL = testUrl;
// Tests must never reach the real LZT or Ascent APIs.
process.env.LZT_USE_FIXTURES = "true";
process.env.ASCENT_API_KEY = "asc_test_vitest";
process.env.ASCENT_WEBHOOK_SECRET = "whsec_vitest";
