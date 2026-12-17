import "server-only";
import { serverEnv } from "@/lib/env";
import { createHttpAscentClient, type AscentClient } from "@/server/ascent/client";
import { createFakeAscentClient } from "@/server/ascent/fake-client";
import { db } from "@/server/db/client";
import { createHttpLztClient, type LztClient } from "@/server/lzt/client";
import { withDryRunPurchases } from "@/server/lzt/dry-run";
import { createFixtureLztClient } from "@/server/lzt/fixture-client";
import type { OrderDeps } from "@/server/orders/deps";

let lzt: LztClient | null = null;
let ascent: AscentClient | null = null;

export function lztClient(): LztClient {
  if (lzt) return lzt;
  const env = serverEnv();
  const base =
    env.lzt.useFixtures || !env.lzt.token
      ? createFixtureLztClient()
      : createHttpLztClient({ baseUrl: env.lzt.baseUrl, token: env.lzt.token, balanceId: env.lzt.balanceId });
  // Fake payments must never trigger real purchases.
  lzt = env.ascent.fake ? withDryRunPurchases(base) : base;
  return lzt;
}

export function ascentClient(): AscentClient {
  if (ascent) return ascent;
  const env = serverEnv();
  ascent = env.ascent.fake ? createFakeAscentClient() : createHttpAscentClient({ baseUrl: env.ascent.baseUrl, apiKey: env.ascent.apiKey });
  return ascent;
}

export function orderDeps(): OrderDeps {
  const env = serverEnv();
  return {
    db: db(),
    lzt: lztClient(),
    ascent: ascentClient(),
    credentialsKey: env.credentialsKey,
    liveMode: env.ascent.fake ? false : env.ascent.liveMode,
    pricing: { margins: env.margins, maxPriceCents: env.maxPriceCents },
    retryDelayMs: 2000,
    maxBuyAttempts: 10,
    now: () => new Date(),
  };
}

export { db };
