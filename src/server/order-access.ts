import "server-only";
import { cookies } from "next/headers";
import { getSessionUser } from "@/server/auth";
import type { OrderAccess } from "@/server/orders/access";

const MAX_AGE_SECONDS = 60 * 60 * 24 * 60;
const cookieName = (orderId: string) => `inject_order_${orderId}`;

/** Keeps a guest's order secret in an httpOnly cookie scoped to this browser. Call from a server action. */
export async function rememberOrderAccess(orderId: string, token: string): Promise<void> {
  (await cookies()).set(cookieName(orderId), token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

/** The signed-in user and the guest secret for this order, whichever this request has. */
export async function readOrderAccess(orderId: string): Promise<OrderAccess> {
  const [user, jar] = await Promise.all([getSessionUser(), cookies()]);
  return { userId: user?.id ?? null, token: jar.get(cookieName(orderId))?.value ?? null };
}
