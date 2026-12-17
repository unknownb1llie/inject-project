import { serverEnv } from "@/lib/env";
import { runFullSync } from "@/server/catalog/run-sync";
import { isAuthorizedCron } from "@/server/cron-auth";
import { db, lztClient } from "@/server/deps";

export const maxDuration = 300;

/** Called every 5 minutes by the Railway cron service. */
export async function POST(request: Request): Promise<Response> {
  const env = serverEnv();
  if (!isAuthorizedCron(request.headers.get("authorization"), env.cronSecret)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const sync = await runFullSync({ db: db(), lzt: lztClient() }, env);
  return Response.json({ sync });
}
