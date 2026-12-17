// Applies pending SQL migrations from ./drizzle. Used in dev, tests and on deploy.
import { config } from "dotenv";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

export async function runMigrations(url: string): Promise<void> {
  const pool = new Pool({ connectionString: url, max: 1 });
  try {
    await migrate(drizzle(pool), { migrationsFolder: "./drizzle" });
  } finally {
    await pool.end();
  }
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/migrate.ts")) {
  config({ path: ".env.local", quiet: true });
  const url = process.argv[2] === "--test" ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL;
  if (!url) throw new Error("database url is not set");
  runMigrations(url)
    .then(() => console.log("migrations applied"))
    .catch((error: unknown) => {
      console.error("migration failed", error);
      process.exit(1);
    });
}
