import { config } from "dotenv";
import { runMigrations } from "../scripts/migrate";

export default async function setup(): Promise<void> {
  config({ path: ".env.local", quiet: true });
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("TEST_DATABASE_URL is required to run tests");
  await runMigrations(url);
}
