import { revalidateTag } from "next/cache";
import { serverEnv } from "@/lib/env";
import { runFullSync } from "@/server/catalog/run-sync";
import { isAuthorizedCron } from "@/server/cron-auth";
import { db, lztClient, orderDeps } from "@/server/deps";
import { sweepStuckOrders } from "@/server/orders/sweep";

export const maxDuration = 300;

/** Called every 15 minutes by the Vercel schedule in vercel.json: recover stuck orders, then refresh the catalog. */
export async function POST(request: Request): Promise<Response> {
  const env = serverEnv();
  if (!isAuthorizedCron(request.headers.get("authorization"), env.cronSecret)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const sweep = await sweepStuckOrders(orderDeps());
  const sync = await runFullSync({ db: db(), lzt: lztClient() }, env);
  revalidateTag("catalog", { expire: 0 });
  return Response.json({ sweep, sync });
}
