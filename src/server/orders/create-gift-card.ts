import { orders } from "@/server/db/schema";
import { findGiftCard } from "@/server/giftcards";
import type { Attribution } from "@/server/meta/attribution";
import type { Buyer } from "./access";
import { attachCharge, buyerColumns, type Placed } from "./create";
import type { OrderDeps } from "./deps";

export type CreateGiftCardResult = Placed | { ok: false; reason: "not_found" | "payment_unavailable" };

/** A VP order for a Riot ID. Nothing is reserved: after payment it waits to be delivered by hand. */
export async function createGiftCardOrder(deps: OrderDeps, buyer: Buyer, vp: number, riotId: string, attribution?: Attribution): Promise<CreateGiftCardResult> {
  const card = findGiftCard(vp);
  if (!card) return { ok: false, reason: "not_found" };

  const { values, accessToken } = buyerColumns(buyer);
  const [row] = await deps.db
    .insert(orders)
    .values({ ...values, ...attribution, kind: "gift_card", giftCardVp: card.vp, riotId, game: "valorant", title: `${card.vp} VP`, priceCents: card.priceCents, costCents: card.referenceCents })
    .returning({ id: orders.id });

  const charged = await attachCharge(deps, row.id, card.priceCents, `Inject · ${card.vp} Valorant Points`);
  return charged ? { ok: true, orderId: row.id, accessToken } : { ok: false, reason: "payment_unavailable" };
}
