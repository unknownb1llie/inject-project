import { and, count, eq } from "drizzle-orm";
import { getListing } from "@/server/catalog/queries";
import { listings, orders } from "@/server/db/schema";
import { mapItem } from "@/server/lzt/mappers";
import { isUniqueViolation, type OrderDeps } from "./deps";
import { transition } from "./status";

export type CreateOrderResult =
  | { ok: true; orderId: string }
  | { ok: false; reason: "not_found" | "unavailable" | "listing_reserved" | "price_changed" | "too_many_pending" | "try_again" | "payment_unavailable" };

const MAX_PENDING_PER_USER = 3;
const GAME_LABEL = { valorant: "Valorant", steam: "Steam", fortnite: "Fortnite" } as const;

export async function createOrder(deps: OrderDeps, userId: string, listingId: number): Promise<CreateOrderResult> {
  const { db } = deps;
  const listing = await getListing(db, listingId);
  if (!listing) return { ok: false, reason: "not_found" };
  if (!listing.available) return { ok: false, reason: "unavailable" };
  if (!listing.purchasable) return { ok: false, reason: "listing_reserved" };

  const [{ pending }] = await db
    .select({ pending: count() })
    .from(orders)
    .where(and(eq(orders.userId, userId), eq(orders.status, "pending_payment")));
  if (pending >= MAX_PENDING_PER_USER) return { ok: false, reason: "too_many_pending" };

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
  if (fresh.priceCents !== listing.priceCents || fresh.costCents !== listing.costCents) {
    await db.update(listings).set({ costCents: fresh.costCents, priceCents: fresh.priceCents, attrs: fresh.attrs }).where(eq(listings.itemId, listingId));
    return { ok: false, reason: "price_changed" };
  }

  let orderId: string;
  try {
    const [row] = await db
      .insert(orders)
      .values({ userId, listingId, game: listing.game, title: listing.title, priceCents: listing.priceCents, costCents: listing.costCents })
      .returning({ id: orders.id });
    orderId = row.id;
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, reason: "listing_reserved" };
    throw error;
  }

  try {
    const charge = await deps.ascent.createCharge({
      orderId,
      amountCents: listing.priceCents,
      description: `Inject · Conta ${GAME_LABEL[listing.game]} #${listing.itemId}`,
    });
    await db
      .update(orders)
      .set({ ascentChargeId: charge.id, pixCopyPaste: charge.pixCopyPaste, pixQr: charge.pixQr, expiresAt: charge.expiresAt, updatedAt: deps.now() })
      .where(eq(orders.id, orderId));
    return { ok: true, orderId };
  } catch (error) {
    console.error("[orders] PIX charge creation failed", { orderId, error });
    await transition(db, orderId, ["pending_payment"], "canceled", deps.now(), { failureReason: "charge_creation_failed" });
    return { ok: false, reason: "payment_unavailable" };
  }
}
