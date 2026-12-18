import { createHash } from "node:crypto";
import { z } from "zod";
import { productData } from "@/lib/meta-pixel";

const GRAPH_URL = "https://graph.facebook.com/v25.0";
const TIMEOUT_MS = 8000;

export type MetaPurchase = {
  orderId: string;
  contentId: string;
  valueCents: number;
  paidAt: Date;
  email: string | null;
  fbp: string | null;
  fbc: string | null;
  clientIp: string | null;
  clientUserAgent: string;
};

export type MetaClient = { sendPurchase(purchase: MetaPurchase): Promise<void> };

type Options = { pixelId: string; accessToken: string; siteUrl: string; testEventCode: string | null };

const errorSchema = z.object({ error: z.object({ message: z.string(), code: z.number().optional() }) });

const hashEmail = (email: string) => createHash("sha256").update(email.trim().toLowerCase()).digest("hex");

/** Meta Conversions API. event_id is the order id, so Meta drops whichever copy (browser or server) comes second. */
export function createMetaClient({ pixelId, accessToken, siteUrl, testEventCode }: Options): MetaClient {
  return {
    async sendPurchase(p) {
      const event = {
        event_name: "Purchase",
        event_time: Math.floor(p.paidAt.getTime() / 1000),
        event_id: p.orderId,
        action_source: "website",
        event_source_url: `${siteUrl}/checkout/${p.orderId}`,
        user_data: {
          ...(p.email && { em: [hashEmail(p.email)] }),
          ...(p.fbp && { fbp: p.fbp }),
          ...(p.fbc && { fbc: p.fbc }),
          ...(p.clientIp && { client_ip_address: p.clientIp }),
          client_user_agent: p.clientUserAgent,
        },
        custom_data: { ...productData({ contentId: p.contentId, priceCents: p.valueCents }), num_items: 1 },
      };
      const res = await fetch(`${GRAPH_URL}/${pixelId}/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: [event], access_token: accessToken, ...(testEventCode && { test_event_code: testEventCode }) }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (res.ok) return;
      const parsed = errorSchema.safeParse(await res.json().catch(() => null));
      throw new Error(`Meta event rejected (HTTP ${res.status}): ${parsed.success ? parsed.data.error.message : "unknown error"}`);
    },
  };
}
