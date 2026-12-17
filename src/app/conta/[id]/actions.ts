"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/server/auth";
import { orderDeps } from "@/server/deps";
import { createOrder, type CreateOrderResult } from "@/server/orders/create";

export type BuyState = { error: string | null };

type FailureReason = Extract<CreateOrderResult, { ok: false }>["reason"];

const MESSAGES: Record<FailureReason, string> = {
  not_found: "Essa conta não existe mais no estoque.",
  unavailable: "Essa conta acabou de ser vendida.",
  listing_reserved: "Outra pessoa está pagando por essa conta agora. Tente de novo em 15 minutos.",
  price_changed: "O preço dessa conta mudou. Recarregue a página para ver o valor novo.",
  too_many_pending: "Você já tem 3 PIX em aberto. Pague ou espere eles expirarem para gerar outro.",
  try_again: "Não deu para reservar agora. Tente de novo em alguns segundos.",
  payment_unavailable: "O PIX está indisponível no momento. Tente de novo em alguns minutos.",
};

const listingIdSchema = z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER);

export async function buyAction(_prev: BuyState, formData: FormData): Promise<BuyState> {
  const parsed = listingIdSchema.safeParse(formData.get("listingId"));
  if (!parsed.success) return { error: "Conta inválida." };
  const user = await requireUser(`/conta/${parsed.data}`);

  const result = await createOrder(orderDeps(), user.id, parsed.data);
  if (!result.ok) return { error: MESSAGES[result.reason] };
  // The reserved account must leave the cached catalog now, not when the cache ages out.
  updateTag("catalog");
  redirect(`/checkout/${result.orderId}`);
}
