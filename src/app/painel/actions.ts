"use server";

import { getSessionUser } from "@/server/auth";
import { orderDeps } from "@/server/deps";
import type { DeliveredCredentials } from "@/server/orders/fulfill";
import { getCredentialsForUser } from "@/server/orders/queries";

export type RevealResult = { ok: true; credentials: DeliveredCredentials } | { ok: false; error: string };

/** Decrypts a delivered order's login for its owner only. */
export async function revealCredentialsAction(orderId: string): Promise<RevealResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Sua sessão expirou. Entre de novo." };
  try {
    const credentials = await getCredentialsForUser(orderDeps(), user.id, orderId);
    if (!credentials) return { ok: false, error: "Login indisponível para esse pedido." };
    return { ok: true, credentials };
  } catch (error) {
    console.error("[painel] credential reveal failed", { orderId, error });
    return { ok: false, error: "Não foi possível abrir o login agora. Tente de novo." };
  }
}
