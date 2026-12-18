import type { OrderDeps } from "./deps";
import { fulfillOrder, refundOrder } from "./fulfill";
import { reportPurchase } from "./report-purchase";
import type { EventOutcome } from "./webhook";

/** Runs the slow follow-up of a webhook outside the request. Failures are logged; the sweep retries. */
export async function runEventFollowUp(deps: OrderDeps, outcome: EventOutcome): Promise<void> {
  try {
    if (outcome.action === "fulfill") await Promise.all([fulfillOrder(deps, outcome.orderId), reportPurchase(deps, outcome.orderId)]);
    if (outcome.action === "refund") await refundOrder(deps, outcome.orderId);
  } catch (error) {
    console.error("[webhook] follow-up failed; sweep will retry", { outcome, error });
  }
}
