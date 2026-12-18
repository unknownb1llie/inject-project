import { and, asc, eq } from "drizzle-orm";
import { getListing } from "@/server/catalog/queries";
import { listings, orders } from "@/server/db/schema";
import { mapItem } from "@/server/lzt/mappers";
import type { Attribution } from "@/server/meta/attribution";
import { coversCost } from "@/server/pricing";
import { newAccessToken, type Buyer } from "./access";
import { isUniqueViolation, type OrderDeps } from "./deps";
import { transition } from "./status";

/** accessToken is the guest's only key to the order (kept in a cookie); null for signed-in buyers. */
export type Placed = { ok: true; orderId: string; accessToken: string | null };

export type CreateOrderResult =
  | Placed
  | { ok: false; reason: "price_changed"; newPriceCents: number }
  | { ok: false; reason: "not_found" | "unavailable" | "listing_reserved" | "try_again" | "payment_unavailable" };

const MAX_PENDING_PER_BUYER = 3;
const GAME_LABEL = { valorant: "Valorant", steam: "Steam", fortnite: "Fortnite" } as const;

/** The buyer columns of a new order, plus the guest's access token. */
export function buyerColumns(buyer: Buyer): { values: Pick<typeof orders.$inferInsert, "userId" | "guestName" | "guestEmail" | "accessTokenHash">; accessToken: string | null } {
  if ("userId" in buyer) return { values: { userId: buyer.userId }, accessToken: null };
  const { token, hash } = newAccessToken();
  return { values: { guestName: buyer.guest.name, guestEmail: buyer.guest.email, accessTokenHash: hash }, accessToken: token };
}

/** Creates the PIX for a freshly inserted order; cancels the order when Ascent fails. */
export async function attachCharge(deps: OrderDeps, orderId: string, amountCents: number, description: string): Promise<boolean> {
  try {
    const charge = await deps.ascent.createCharge({ orderId, amountCents, description });
    await deps.db
      .update(orders)
      .set({ ascentChargeId: charge.id, pixCopyPaste: charge.pixCopyPaste, pixQr: charge.pixQr, expiresAt: charge.expiresAt, updatedAt: deps.now() })
      .where(eq(orders.id, orderId));
    return true;
  } catch (error) {
    console.error("[orders] PIX charge creation failed", { orderId, error });
    await transition(deps.db, orderId, ["pending_payment"], "canceled", deps.now(), { failureReason: "charge_creation_failed" });
    return false;
  }
}

export async function createOrder(deps: OrderDeps, buyer: Buyer, listingId: number, attribution?: Attribution): Promise<CreateOrderResult> {
  const { db } = deps;
  const listing = await getListing(db, listingId);
  if (!listing) return { ok: false, reason: "not_found" };
  if (!listing.available) return { ok: false, reason: "unavailable" };
  if (!listing.purchasable) return { ok: false, reason: "listing_reserved" };

  // Re-check against LZT right before charging: the server is the source of truth for price.
  let item;
  try {
    item = await deps.lzt.getItem(listingId);
  } catch (error) {
    console.error("[orders] LZT recheck failed", { listingId, error });
    return { ok: false, reason: "try_again" };
  }
  const fresh = item ? mapItem(listing.game, item, { margin: deps.pricing.margins[listing.game], maxPriceCents: deps.pricing.maxPriceCents }) : null;
  if (!fresh) {
    await db.update(listings).set({ available: false }).where(eq(listings.itemId, listingId));
    return { ok: false, reason: "unavailable" };
  }
  // Exchange-rate drift is absorbed: the buyer pays what they saw while the margin still holds.
  if (!coversCost(listing.priceCents, fresh.costCents, deps.pricing.margins[listing.game])) {
    await db.update(listings).set({ costCents: fresh.costCents, priceCents: fresh.priceCents, attrs: fresh.attrs }).where(eq(listings.itemId, listingId));
    return { ok: false, reason: "price_changed", newPriceCents: fresh.priceCents };
  }
  if (fresh.costCents !== listing.costCents) {
    await db.update(listings).set({ costCents: fresh.costCents }).where(eq(listings.itemId, listingId));
  }

  await releaseOldestPending(deps, buyer);

  const { values, accessToken } = buyerColumns(buyer);
  let orderId: string;
  try {
    const [row] = await db
      .insert(orders)
      .values({ ...values, ...attribution, kind: "account", listingId, game: listing.game, title: listing.title, priceCents: listing.priceCents, costCents: fresh.costCents })
      .returning({ id: orders.id });
    orderId = row.id;
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, reason: "listing_reserved" };
    throw error;
  }

  const charged = await attachCharge(deps, orderId, listing.priceCents, `Inject · Conta ${GAME_LABEL[listing.game]} #${listing.itemId}`);
  return charged ? { ok: true, orderId, accessToken } : { ok: false, reason: "payment_unavailable" };
}

/**
 * Each open PIX holds an account for 15 minutes, so one buyer may hold at most MAX_PENDING_PER_BUYER.
 * Instead of refusing a new purchase, the oldest open orders give way. Paying one of them later is
 * still honoured by markPaid, or refunded if someone else bought the account meanwhile.
 */
async function releaseOldestPending(deps: OrderDeps, buyer: Buyer): Promise<void> {
  const sameBuyer = "userId" in buyer ? eq(orders.userId, buyer.userId) : eq(orders.guestEmail, buyer.guest.email);
  const pending = await deps.db
    .select({ id: orders.id })
    .from(orders)
    .where(and(sameBuyer, eq(orders.kind, "account"), eq(orders.status, "pending_payment")))
    .orderBy(asc(orders.createdAt));
  for (const order of pending.slice(0, Math.max(0, pending.length - MAX_PENDING_PER_BUYER + 1))) {
    await transition(deps.db, order.id, ["pending_payment"], "canceled", deps.now(), { failureReason: "replaced_by_newer_order" });
  }
}
