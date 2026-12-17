import { and, desc, eq, gte, sql } from "drizzle-orm";
import { z } from "zod";
import { decrypt } from "@/server/crypto";
import type { Db } from "@/server/db/client";
import { orderCredentials, orders, webhookEvents } from "@/server/db/schema";
import { accessCondition, type OrderAccess } from "./access";
import type { OrderDeps } from "./deps";
import type { DeliveredCredentials } from "./fulfill";

const publicColumns = {
  id: orders.id,
  kind: orders.kind,
  listingId: orders.listingId,
  giftCardVp: orders.giftCardVp,
  game: orders.game,
  title: orders.title,
  priceCents: orders.priceCents,
  status: orders.status,
  pixCopyPaste: orders.pixCopyPaste,
  pixQr: orders.pixQr,
  expiresAt: orders.expiresAt,
  paidAt: orders.paidAt,
  deliveredAt: orders.deliveredAt,
  createdAt: orders.createdAt,
};

export type OrderView = { [K in keyof typeof publicColumns]: (typeof orders.$inferSelect)[K] };

const isUuid = (value: string) => z.uuid().safeParse(value).success;

/** The order, if this access (its owner, or the guest holding its token) may see it. */
export async function getOrder(db: Db, access: OrderAccess, orderId: string): Promise<OrderView | null> {
  const allowed = accessCondition(access);
  if (!allowed || !isUuid(orderId)) return null;
  const [row] = await db.select(publicColumns).from(orders).where(and(eq(orders.id, orderId), allowed));
  return row ?? null;
}

export type RecentSale = { game: OrderView["game"]; title: string; priceCents: number; soldAt: string };

const SALES_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

/** Public social proof: real deliveries from the last week, with nothing that identifies the buyer. */
export async function listRecentSales(db: Db, now: Date, limit: number): Promise<RecentSale[]> {
  const rows = await db
    .select({ game: orders.game, title: orders.title, priceCents: orders.priceCents, deliveredAt: orders.deliveredAt })
    .from(orders)
    .where(
      and(
        eq(orders.status, "delivered"),
        eq(orders.kind, "account"),
        gte(orders.deliveredAt, new Date(now.getTime() - SALES_WINDOW_MS)),
        // Test-mode payments are recorded as sim_<chargeId>; they are not sales.
        sql`not exists (select 1 from ${webhookEvents} where ${webhookEvents.eventId} = 'sim_' || ${orders.ascentChargeId})`,
      ),
    )
    .orderBy(desc(orders.deliveredAt))
    .limit(limit);
  return rows.flatMap((r) => (r.deliveredAt ? [{ game: r.game, title: r.title, priceCents: r.priceCents, soldAt: r.deliveredAt.toISOString() }] : []));
}

export async function listOrdersForUser(db: Db, userId: string): Promise<OrderView[]> {
  return db.select(publicColumns).from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt)).limit(100);
}

const credentialsSchema = z.object({
  login: z.string(),
  password: z.string(),
  email: z.object({ login: z.string(), password: z.string() }).optional(),
});

export async function getCredentials(deps: Pick<OrderDeps, "db" | "credentialsKey">, access: OrderAccess, orderId: string): Promise<DeliveredCredentials | null> {
  const allowed = accessCondition(access);
  if (!allowed || !isUuid(orderId)) return null;
  const [row] = await deps.db
    .select({ ciphertext: orderCredentials.ciphertext, iv: orderCredentials.iv, tag: orderCredentials.tag })
    .from(orderCredentials)
    .innerJoin(orders, eq(orders.id, orderCredentials.orderId))
    .where(and(eq(orders.id, orderId), allowed, eq(orders.kind, "account"), eq(orders.status, "delivered")));
  if (!row) return null;
  return credentialsSchema.parse(JSON.parse(decrypt(row, deps.credentialsKey)));
}
