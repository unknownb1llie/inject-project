"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { resolveBuyer, type GuestFields } from "@/server/buyer";
import { orderDeps } from "@/server/deps";
import { readAttribution } from "@/server/meta/read-attribution";
import { rememberOrderAccess } from "@/server/order-access";
import { createOrder, type CreateOrderResult } from "@/server/orders/create";

export type BuyState = { error: string | null; field?: "name" | "email"; values?: GuestFields; newPriceCents?: number };

type FailureReason = Exclude<Extract<CreateOrderResult, { ok: false }>["reason"], "price_changed">;

const MESSAGES: Record<FailureReason, string> = {
  not_found: "Essa conta não existe mais no estoque.",
  unavailable: "Essa conta acabou de ser vendida.",
  listing_reserved: "Outra pessoa está pagando por essa conta agora. Tente de novo em 15 minutos.",
  try_again: "Não deu para reservar agora. Tente de novo em alguns segundos.",
  payment_unavailable: "O PIX está indisponível no momento. Tente de novo em alguns minutos.",
};

const listingIdSchema = z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER);

export async function buyAction(_prev: BuyState, formData: FormData): Promise<BuyState> {
  const parsed = listingIdSchema.safeParse(formData.get("listingId"));
  if (!parsed.success) return { error: "Conta inválida." };
  const buyer = await resolveBuyer(formData);
  if (!buyer.ok) return { error: buyer.error, field: buyer.field, values: buyer.values };

  const result = await createOrder(orderDeps(), buyer.buyer, parsed.data, await readAttribution());
  if (!result.ok && result.reason === "price_changed") {
    // Refresh the page so the price shown above matches the one the next click will charge.
    updateTag("catalog");
    return { error: null, newPriceCents: result.newPriceCents, values: "guest" in buyer.buyer ? buyer.buyer.guest : undefined };
  }
  if (!result.ok) return { error: MESSAGES[result.reason] };
  if (result.accessToken) await rememberOrderAccess(result.orderId, result.accessToken);
  // The reserved account must leave the cached catalog now, not when the cache ages out.
  updateTag("catalog");
  redirect(`/checkout/${result.orderId}`);
}
