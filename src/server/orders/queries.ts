import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { decrypt } from "@/server/crypto";
import type { Db } from "@/server/db/client";
import { orderCredentials, orders } from "@/server/db/schema";
import type { OrderDeps } from "./deps";
import type { DeliveredCredentials } from "./fulfill";

const publicColumns = {
  id: orders.id,
  listingId: orders.listingId,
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

export async function getOrderForUser(db: Db, userId: string, orderId: string): Promise<OrderView | null> {
  if (!isUuid(orderId)) return null;
  const [row] = await db.select(publicColumns).from(orders).where(and(eq(orders.id, orderId), eq(orders.userId, userId)));
  return row ?? null;
}

export async function listOrdersForUser(db: Db, userId: string): Promise<OrderView[]> {
  return db.select(publicColumns).from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt)).limit(100);
}

const credentialsSchema = z.object({
  login: z.string(),
  password: z.string(),
  email: z.object({ login: z.string(), password: z.string() }).optional(),
});

export async function getCredentialsForUser(deps: Pick<OrderDeps, "db" | "credentialsKey">, userId: string, orderId: string): Promise<DeliveredCredentials | null> {
  if (!isUuid(orderId)) return null;
  const [row] = await deps.db
    .select({ ciphertext: orderCredentials.ciphertext, iv: orderCredentials.iv, tag: orderCredentials.tag })
    .from(orderCredentials)
    .innerJoin(orders, eq(orders.id, orderCredentials.orderId))
    .where(and(eq(orders.id, orderId), eq(orders.userId, userId), eq(orders.status, "delivered")));
  if (!row) return null;
  return credentialsSchema.parse(JSON.parse(decrypt(row, deps.credentialsKey)));
}
