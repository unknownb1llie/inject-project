import { createHash, randomBytes } from "node:crypto";
import { eq, or, type SQL } from "drizzle-orm";
import { orders } from "@/server/db/schema";
import type { Guest } from "@/lib/guest";

/** Who is placing an order. */
export type Buyer = { userId: string } | { guest: Guest };

/** Who is asking to see an order: the signed-in user, and/or the secret from a guest's cookie. */
export type OrderAccess = { userId: string | null; token: string | null };

export function hashAccessToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function newAccessToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashAccessToken(token) };
}

/** The condition that limits a query to orders this access may see, or null when it may see none. */
export function accessCondition(access: OrderAccess): SQL | undefined {
  const conditions = [
    ...(access.userId ? [eq(orders.userId, access.userId)] : []),
    ...(access.token ? [eq(orders.accessTokenHash, hashAccessToken(access.token))] : []),
  ];
  return conditions.length > 0 ? or(...conditions) : undefined;
}
