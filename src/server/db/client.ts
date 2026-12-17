import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type Db = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { injectPool?: Pool };

function pool(): Pool {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  // Reuse one pool across hot reloads in dev.
  globalForDb.injectPool ??= new Pool({ connectionString: url, max: 10 });
  return globalForDb.injectPool;
}

let instance: Db | null = null;

export function db(): Db {
  instance ??= drizzle(pool(), { schema });
  return instance;
}

export async function closeDb(): Promise<void> {
  await globalForDb.injectPool?.end();
  globalForDb.injectPool = undefined;
  instance = null;
}
