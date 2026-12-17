import { after } from "next/server";
import { getSessionUser } from "@/server/auth";
import { orderDeps } from "@/server/deps";
import { runEventFollowUp } from "@/server/orders/after-event";
import { checkPayment } from "@/server/orders/check-payment";
import { getOrderForUser } from "@/server/orders/queries";

const noStore = { "Cache-Control": "no-store" };

/** Checkout polling: the order's status, only for its owner. While waiting for PIX it also asks Ascent directly. */
export async function GET(_request: Request, ctx: RouteContext<"/api/orders/[id]">): Promise<Response> {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401, headers: noStore });
  const { id } = await ctx.params;
  const deps = orderDeps();
  const order = await getOrderForUser(deps.db, user.id, id);
  if (!order) return Response.json({ error: "not_found" }, { status: 404, headers: noStore });
  if (order.status !== "pending_payment") return Response.json({ status: order.status }, { headers: noStore });

  try {
    const outcome = await checkPayment(deps, user.id, id);
    if (outcome.action === "fulfill" || outcome.action === "refund") {
      after(() => runEventFollowUp(deps, outcome));
      return Response.json({ status: outcome.action === "fulfill" ? "paid" : "refunding" }, { headers: noStore });
    }
  } catch (error) {
    // The webhook and the sweep still cover this order; the poll just reports what we know.
    console.error("[orders] payment check failed", { orderId: id, error });
  }
  return Response.json({ status: order.status }, { headers: noStore });
}
