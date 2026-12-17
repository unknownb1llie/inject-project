import { config } from "dotenv";
import { runMigrations } from "../scripts/migrate";

/** Fresh test database with the fixture catalog. */
export default async function setup(): Promise<void> {
  config({ path: ".env.local", quiet: true });
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("TEST_DATABASE_URL is required for e2e");
  process.env.DATABASE_URL = url;
  process.env.LZT_USE_FIXTURES = "true";
  process.env.ASCENT_FAKE = "true";

  await runMigrations(url);
  const [{ resetTestDb }, { serverEnv }, { db, closeDb }, { runFullSync }, { createFixtureLztClient }] = await Promise.all([
    import("../tests/db"),
    import("../src/lib/env"),
    import("../src/server/db/client"),
    import("../src/server/catalog/run-sync"),
    import("../src/server/lzt/fixture-client"),
  ]);
  await resetTestDb();
  await runFullSync({ db: db(), lzt: createFixtureLztClient() }, serverEnv(), 1);
  await closeDb();
}
