"use server";

import { after } from "next/server";
import { serverEnv } from "@/lib/env";
import { orderDeps } from "@/server/deps";
import { readOrderAccess } from "@/server/order-access";
import { runEventFollowUp } from "@/server/orders/after-event";
import { simulatePayment } from "@/server/orders/simulate";

/** Local development only (ASCENT_FAKE=true): pays the PIX without money. */
export async function simulatePaymentAction(orderId: string): Promise<{ ok: boolean }> {
  if (!serverEnv().ascent.fake) return { ok: false };
  const deps = orderDeps();
  const outcome = await simulatePayment(deps, await readOrderAccess(orderId), orderId);
  if (!outcome) return { ok: false };
  after(() => runEventFollowUp(deps, outcome));
  return { ok: true };
}
