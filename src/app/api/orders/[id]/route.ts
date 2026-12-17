import { getSessionUser } from "@/server/auth";
import { db } from "@/server/db/client";
import { getOrderForUser } from "@/server/orders/queries";

const noStore = { "Cache-Control": "no-store" };

/** Checkout polling: the order's status, only for its owner. */
export async function GET(_request: Request, ctx: RouteContext<"/api/orders/[id]">): Promise<Response> {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401, headers: noStore });
  const { id } = await ctx.params;
  const order = await getOrderForUser(db(), user.id, id);
  if (!order) return Response.json({ error: "not_found" }, { status: 404, headers: noStore });
  return Response.json({ status: order.status }, { headers: noStore });
}
