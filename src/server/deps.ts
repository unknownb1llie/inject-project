import "server-only";
import { serverEnv } from "@/lib/env";
import { db } from "@/server/db/client";
import { createHttpLztClient, type LztClient } from "@/server/lzt/client";
import { createFixtureLztClient } from "@/server/lzt/fixture-client";

let lzt: LztClient | null = null;

export function lztClient(): LztClient {
  if (lzt) return lzt;
  const env = serverEnv();
  lzt =
    env.lzt.useFixtures || !env.lzt.token
      ? createFixtureLztClient()
      : createHttpLztClient({ baseUrl: env.lzt.baseUrl, token: env.lzt.token, balanceId: env.lzt.balanceId });
  return lzt;
}

export { db };
