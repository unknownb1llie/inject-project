import { isIP } from "node:net";
import type { orders } from "@/server/db/schema";

/** What Meta needs to match a purchase to an ad click; the PIX webhook carries none of it. */
export type Attribution = Pick<typeof orders.$inferSelect, "metaFbp" | "metaFbc" | "clientIp" | "clientUserAgent">;

const META_COOKIE = /^fb\.\d+\.\d+\.[\w.-]{1,500}$/;
const MAX_USER_AGENT = 1000;

type Source = { fbp: string | undefined; fbc: string | undefined; forwardedFor: string | null; userAgent: string | null };

export function parseAttribution({ fbp, fbc, forwardedFor, userAgent }: Source): Attribution {
  const cookie = (value: string | undefined) => (value && META_COOKIE.test(value) ? value : null);
  const ip = forwardedFor?.split(",")[0].trim() ?? "";
  return {
    metaFbp: cookie(fbp),
    metaFbc: cookie(fbc),
    clientIp: isIP(ip) ? ip : null,
    clientUserAgent: userAgent?.slice(0, MAX_USER_AGENT) || null,
  };
}
