import { connection } from "next/server";
import { serverEnv } from "@/lib/env";
import { cachedRecentSales } from "@/server/orders/cached";
import { SalesToast } from "./SalesToast";

/** Real deliveries only; simulated payments never show up as sales. */
export async function RecentSales() {
  // Sales are request-time data, like the catalog: never prerendered at build.
  await connection();
  if (serverEnv().ascent.fake) return null;
  const sales = await cachedRecentSales();
  if (sales.length === 0) return null;
  return <SalesToast sales={sales} />;
}
