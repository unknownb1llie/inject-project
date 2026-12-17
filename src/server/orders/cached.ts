import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/server/db/client";
import { listRecentSales } from "./queries";

export async function cachedRecentSales() {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 240 });
  cacheTag("sales");
  return listRecentSales(db(), new Date(), 12);
}
