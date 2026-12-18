import "server-only";
import { serverEnv } from "@/lib/env";
import { META_PIXEL_ID } from "@/lib/meta-pixel";
import { createHttpAscentClient, type AscentClient } from "@/server/ascent/client";
import { createFakeAscentClient } from "@/server/ascent/fake-client";
import { db } from "@/server/db/client";
import { createHttpLztClient, type LztClient } from "@/server/lzt/client";
import { withDryRunPurchases } from "@/server/lzt/dry-run";
import { createFixtureLztClient } from "@/server/lzt/fixture-client";
import { createMetaClient, type MetaClient } from "@/server/meta/client";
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

/** Only real payments are reported to Meta. */
function metaClient(): MetaClient | null {
  const env = serverEnv();
  if (env.ascent.fake || !env.ascent.liveMode) return null;
  if (!env.meta.accessToken) {
    console.warn("[meta] META_CAPI_ACCESS_TOKEN is not set; purchases are not sent from the server");
    return null;
  }
  return createMetaClient({ pixelId: META_PIXEL_ID, accessToken: env.meta.accessToken, siteUrl: env.siteUrl, testEventCode: env.meta.testEventCode });
}

export function orderDeps(): OrderDeps {
  const env = serverEnv();
  return {
    db: db(),
    lzt: lztClient(),
    ascent: ascentClient(),
    meta: metaClient(),
    credentialsKey: env.credentialsKey,
    liveMode: env.ascent.fake ? false : env.ascent.liveMode,
    pricing: { margins: env.margins, maxPriceCents: env.maxPriceCents },
    retryDelayMs: 2000,
    maxBuyAttempts: 10,
    now: () => new Date(),
  };
}

export { db };
