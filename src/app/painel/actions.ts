"use server";

import { orderDeps } from "@/server/deps";
import type { DeliveredCredentials } from "@/server/orders/fulfill";
import { readOrderAccess } from "@/server/order-access";
import { getCredentials } from "@/server/orders/queries";

export type RevealResult = { ok: true; credentials: DeliveredCredentials } | { ok: false; error: string };

/** Decrypts a delivered order's login for its owner or the guest who bought it, and nobody else. */
export async function revealCredentialsAction(orderId: string): Promise<RevealResult> {
  try {
    const credentials = await getCredentials(orderDeps(), await readOrderAccess(orderId), orderId);
    if (!credentials) return { ok: false, error: "Login indisponível para esse pedido." };
    return { ok: true, credentials };
  } catch (error) {
    console.error("[painel] credential reveal failed", { orderId, error });
    return { ok: false, error: "Não foi possível abrir o login agora. Tente de novo." };
  }
}
