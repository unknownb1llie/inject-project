"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { parseRiotId } from "@/lib/riot-id";
import { resolveBuyer, type GuestFields } from "@/server/buyer";
import { orderDeps } from "@/server/deps";
import { readAttribution } from "@/server/meta/read-attribution";
import { rememberOrderAccess } from "@/server/order-access";
import { createGiftCardOrder } from "@/server/orders/create-gift-card";

export type RiotFields = { name: string; tag: string };
export type GiftCardState = {
  error: string | null;
  field?: "name" | "email" | "riotName" | "riotTag";
  values?: GuestFields;
  riot?: RiotFields;
  vp?: number;
};

const vpSchema = z.coerce.number().int().positive();
const text = (value: FormDataEntryValue | null) => (typeof value === "string" ? value : "");

export async function buyGiftCardAction(_prev: GiftCardState, formData: FormData): Promise<GiftCardState> {
  const riot = { name: text(formData.get("riotName")), tag: text(formData.get("riotTag")) };
  const values = { name: text(formData.get("name")), email: text(formData.get("email")) };
  const vp = vpSchema.safeParse(formData.get("vp"));
  if (!vp.success) return { error: "Escolha quantos VP você quer.", riot, values };
  const kept = { riot, values, vp: vp.data };

  const riotId = parseRiotId(riot);
  if (!riotId.ok) return { error: riotId.error, field: riotId.field, ...kept };
  const buyer = await resolveBuyer(formData);
  if (!buyer.ok) return { error: buyer.error, field: buyer.field, ...kept };

  const result = await createGiftCardOrder(orderDeps(), buyer.buyer, vp.data, riotId.riotId, await readAttribution());
  if (!result.ok) {
    return {
      error: result.reason === "not_found" ? "Esse pacote de VP não está disponível." : "O PIX está indisponível no momento. Tente de novo em alguns minutos.",
      ...kept,
    };
  }
  if (result.accessToken) await rememberOrderAccess(result.orderId, result.accessToken);
  redirect(`/checkout/${result.orderId}`);
}
