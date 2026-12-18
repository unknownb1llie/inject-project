import type { AscentClient } from "@/server/ascent/client";
import type { Db } from "@/server/db/client";
import type { Game } from "@/server/db/schema";
import type { LztClient } from "@/server/lzt/client";
import type { MetaClient } from "@/server/meta/client";

export type OrderDeps = {
  db: Db;
  lzt: LztClient;
  ascent: AscentClient;
  /** null when sales are not reported to Meta (test mode or no token). */
  meta: MetaClient | null;
  credentialsKey: Buffer;
  /** true when using an asc_live_ key; events from the other mode are ignored. */
  liveMode: boolean;
  pricing: { margins: Record<Game, number>; maxPriceCents: number };
  retryDelayMs: number;
  maxBuyAttempts: number;
  now: () => Date;
};

/** Postgres unique_violation, unwrapped from drizzle's query error if needed. */
export function isUniqueViolation(error: unknown): boolean {
  for (let e: unknown = error, depth = 0; e && depth < 3; depth++) {
    if (typeof e === "object" && "code" in e && e.code === "23505") return true;
    e = typeof e === "object" && "cause" in e ? e.cause : null;
  }
  return false;
}
