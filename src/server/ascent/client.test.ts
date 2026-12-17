import { describe, expect, it } from "vitest";
import { AscentError, createHttpAscentClient, parseAscentEvent } from "./client";

type Call = { url: string; init: RequestInit | undefined };

function fakeFetch(status: number, body: unknown, calls: Call[] = []): typeof fetch {
  return async (input, init) => {
    calls.push({ url: String(input), init });
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  };
}

const charge = {
  id: "8d6f2f0e-1a1b-4c3d-9e8f-000000000001",
  object: "charge",
  status: "pending",
  amount_cents: 6590,
  external_id: "order-1",
  pix: { copy_paste: "00020126...", qr_code: "data:image/png;base64,AAAA" },
  expires_at: "2026-12-17T12:15:00Z",
  livemode: false,
};

const base = { baseUrl: "https://ascent.test/api/v1", apiKey: "asc_test_key" };

describe("createHttpAscentClient", () => {
  it("creates a pix charge with idempotency key, cents and 15 min expiry", async () => {
    const calls: Call[] = [];
    const client = createHttpAscentClient({ ...base, fetch: fakeFetch(201, charge, calls) });
    const result = await client.createCharge({ orderId: "order-1", amountCents: 6590, description: "Conta Valorant #1" });
    expect(result).toEqual({
      id: charge.id,
      status: "pending",
      pixCopyPaste: "00020126...",
      pixQr: "data:image/png;base64,AAAA",
      expiresAt: new Date("2026-12-17T12:15:00Z"),
    });
    expect(calls[0].url).toBe("https://ascent.test/api/v1/charges");
    const headers = new Headers(calls[0].init?.headers);
    expect(headers.get("authorization")).toBe("Bearer asc_test_key");
    expect(headers.get("idempotency-key")).toBe("order-1");
    expect(JSON.parse(String(calls[0].init?.body))).toEqual({
      amount_cents: 6590,
      description: "Conta Valorant #1",
      external_id: "order-1",
      method: "pix",
      expires_in: 900,
    });
  });

  it("refunds the whole charge with a deterministic idempotency key", async () => {
    const calls: Call[] = [];
    const client = createHttpAscentClient({ ...base, fetch: fakeFetch(201, { id: "r1", object: "refund", status: "processing" }, calls) });
    expect(await client.refund({ chargeId: charge.id, orderId: "order-1", reason: "Conta indisponível" })).toEqual({ id: "r1", status: "processing" });
    expect(calls[0].url).toBe(`https://ascent.test/api/v1/charges/${charge.id}/refunds`);
    expect(new Headers(calls[0].init?.headers).get("idempotency-key")).toBe("refund-order-1");
  });

  it("raises AscentError with the API error code", async () => {
    const client = createHttpAscentClient({ ...base, fetch: fakeFetch(422, { error: { code: "invalid_amount", message: "bad" } }) });
    await expect(client.createCharge({ orderId: "o", amountCents: 1, description: "x" })).rejects.toMatchObject({ code: "invalid_amount", status: 422 });
    await expect(client.createCharge({ orderId: "o", amountCents: 1, description: "x" })).rejects.toBeInstanceOf(AscentError);
  });

  it("refuses to simulate payments with a live key", async () => {
    const client = createHttpAscentClient({ ...base, apiKey: "asc_live_key", fetch: fakeFetch(200, charge) });
    await expect(client.simulate(charge.id, "paid")).rejects.toThrow(/live/);
  });
});

describe("parseAscentEvent", () => {
  it("extracts the event id, type, mode and charge reference", () => {
    const event = parseAscentEvent(
      JSON.stringify({ id: "evt_1", type: "charge.paid", livemode: false, created_at: "2026-12-17T12:00:00Z", data: { object: { id: charge.id, object: "charge", status: "paid", amount_cents: 6590, external_id: "order-1" } } }),
    );
    expect(event).toEqual({ id: "evt_1", type: "charge.paid", livemode: false, chargeId: charge.id, externalId: "order-1", amountCents: 6590 });
  });

  it("uses charge_id as the charge reference for refund events", () => {
    const event = parseAscentEvent(
      JSON.stringify({ id: "evt_2", type: "refund.completed", livemode: false, data: { object: { id: "ref_1", object: "refund", status: "completed", charge_id: charge.id, amount_cents: 6590 } } }),
    );
    expect(event.chargeId).toBe(charge.id);
  });

  it("throws on a payload that is not an Ascent event", () => {
    expect(() => parseAscentEvent('{"hello":"world"}')).toThrow();
    expect(() => parseAscentEvent("not json")).toThrow();
  });
});
