import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMetaClient, type MetaPurchase } from "./client";

const purchase: MetaPurchase = {
  orderId: "order-1",
  contentId: "42",
  valueCents: 8990,
  paidAt: new Date("2026-12-18T12:00:00Z"),
  email: " Ana@Example.com ",
  fbp: "fb.1.1.2",
  fbc: null,
  clientIp: "200.1.2.3",
  clientUserAgent: "UA",
};

const options = { pixelId: "123", accessToken: "secret-token", siteUrl: "https://shop.test", testEventCode: null };

afterEach(() => vi.unstubAllGlobals());

describe("createMetaClient", () => {
  it("sends the purchase with the order id, amount and hashed email", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => Response.json({ events_received: 1 }));
    vi.stubGlobal("fetch", fetchMock);
    await createMetaClient(options).sendPurchase(purchase);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://graph.facebook.com/v25.0/123/events");
    expect(JSON.parse(String(init?.body))).toEqual({
      access_token: "secret-token",
      data: [
        {
          event_name: "Purchase",
          event_time: 1797595200,
          event_id: "order-1",
          action_source: "website",
          event_source_url: "https://shop.test/checkout/order-1",
          user_data: { em: [createHash("sha256").update("ana@example.com").digest("hex")], fbp: "fb.1.1.2", client_ip_address: "200.1.2.3", client_user_agent: "UA" },
          custom_data: { content_ids: ["42"], content_type: "product", value: 89.9, currency: "BRL", num_items: 1 },
        },
      ],
    });
  });

  it("adds the test event code when configured", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => Response.json({ events_received: 1 }));
    vi.stubGlobal("fetch", fetchMock);
    await createMetaClient({ ...options, testEventCode: "TEST1" }).sendPurchase(purchase);
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toMatchObject({ test_event_code: "TEST1" });
  });

  it("fails with Meta's message and never the token", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: { message: "Invalid OAuth access token", code: 190 } }, { status: 400 })));
    const error: unknown = await createMetaClient(options).sendPurchase(purchase).catch((e: unknown) => e);
    expect(String(error)).toContain("Invalid OAuth access token");
    expect(String(error)).not.toContain("secret-token");
  });
});
