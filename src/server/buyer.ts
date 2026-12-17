import "server-only";
import { type Guest, parseGuest } from "@/lib/guest";
import { getSessionUser } from "@/server/auth";
import type { Buyer } from "@/server/orders/access";

export type GuestFields = Guest;
export type BuyerResult = { ok: true; buyer: Buyer } | { ok: false; field: "name" | "email"; error: string; values: GuestFields };

/** The signed-in user, or the guest described by the form's name and email fields. */
export async function resolveBuyer(formData: FormData): Promise<BuyerResult> {
  const user = await getSessionUser();
  if (user) return { ok: true, buyer: { userId: user.id } };
  const name = formData.get("name");
  const email = formData.get("email");
  const parsed = parseGuest({ name, email });
  if (parsed.ok) return { ok: true, buyer: { guest: parsed.guest } };
  const values = { name: typeof name === "string" ? name : "", email: typeof email === "string" ? email : "" };
  return { ok: false, field: parsed.field, error: parsed.error, values };
}
