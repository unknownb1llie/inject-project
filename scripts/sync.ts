// Manual catalog sync for local dev: `npm run sync`.
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

async function main(): Promise<void> {
  const [{ serverEnv }, { db, closeDb }, { runFullSync }, { createHttpLztClient }, { createFixtureLztClient }] = await Promise.all([
    import("../src/lib/env"),
    import("../src/server/db/client"),
    import("../src/server/catalog/run-sync"),
    import("../src/server/lzt/client"),
    import("../src/server/lzt/fixture-client"),
  ]);
  const env = serverEnv();
  const lzt =
    env.lzt.useFixtures || !env.lzt.token
      ? createFixtureLztClient()
      : createHttpLztClient({ baseUrl: env.lzt.baseUrl, token: env.lzt.token, balanceId: env.lzt.balanceId });
  const pages = Number(process.argv[2] ?? 5);
  console.log(`syncing (${env.lzt.useFixtures ? "fixtures" : "LZT API"}, ${pages} pages/game)…`);
  const report = await runFullSync({ db: db(), lzt }, env, pages);
  console.log(JSON.stringify(report, null, 2));
  await closeDb();
}

main().catch((error: unknown) => {
  console.error("sync failed", error);
  process.exit(1);
});
