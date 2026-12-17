import { z } from "zod";

export type Charge = {
  id: string;
  status: "pending" | "paid" | "expired" | "canceled";
  pixCopyPaste: string | null;
  pixQr: string | null;
  expiresAt: Date | null;
};
export type Refund = { id: string; status: "processing" | "completed" | "failed" };

export interface AscentClient {
  createCharge(input: { orderId: string; amountCents: number; description: string }): Promise<Charge>;
  getCharge(chargeId: string): Promise<Charge>;
  refund(input: { chargeId: string; orderId: string; reason: string }): Promise<Refund>;
  /** Sandbox only: forces a charge status. */
  simulate(chargeId: string, status: "paid" | "expired"): Promise<Charge>;
}

export class AscentError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
  ) {
    super(message);
    this.name = "AscentError";
  }
}

const chargeSchema = z.looseObject({
  id: z.string(),
  status: z.enum(["pending", "paid", "expired", "canceled"]),
  pix: z.looseObject({ copy_paste: z.string(), qr_code: z.string() }).nullish(),
  expires_at: z.string().nullish(),
});
const refundSchema = z.looseObject({ id: z.string(), status: z.enum(["processing", "completed", "failed"]) });
const errorSchema = z.looseObject({ error: z.looseObject({ code: z.string(), message: z.string() }) });

const eventSchema = z.looseObject({
  id: z.string().min(1),
  type: z.string().min(1),
  livemode: z.boolean(),
  data: z.looseObject({
    object: z.looseObject({
      id: z.string(),
      object: z.string().nullish(),
      charge_id: z.string().nullish(),
      external_id: z.string().nullish(),
      amount_cents: z.number().int().nullish(),
    }),
  }),
});

export type AscentEvent = {
  id: string;
  type: string;
  livemode: boolean;
  chargeId: string;
  externalId: string | null;
  amountCents: number | null;
};

export function parseAscentEvent(rawBody: string): AscentEvent {
  const e = eventSchema.parse(JSON.parse(rawBody));
  const obj = e.data.object;
  // Refund events carry the refund as the object and point at the charge via charge_id.
  const chargeId = obj.object === "refund" && obj.charge_id ? obj.charge_id : obj.id;
  return { id: e.id, type: e.type, livemode: e.livemode, chargeId, externalId: obj.external_id ?? null, amountCents: obj.amount_cents ?? null };
}

const toCharge = (raw: unknown): Charge => {
  const c = chargeSchema.parse(raw);
  return { id: c.id, status: c.status, pixCopyPaste: c.pix?.copy_paste ?? null, pixQr: c.pix?.qr_code ?? null, expiresAt: c.expires_at ? new Date(c.expires_at) : null };
};

const PIX_VALIDITY_SECONDS = 900;

export function createHttpAscentClient(options: { baseUrl: string; apiKey: string; fetch?: typeof fetch }): AscentClient {
  const doFetch = options.fetch ?? fetch;

  async function call(path: string, init: { method: "GET" | "POST"; body?: unknown; idempotencyKey?: string }): Promise<unknown> {
    const headers: Record<string, string> = { authorization: `Bearer ${options.apiKey}`, accept: "application/json" };
    if (init.body !== undefined) headers["content-type"] = "application/json";
    if (init.idempotencyKey) headers["idempotency-key"] = init.idempotencyKey;
    const res = await doFetch(`${options.baseUrl}${path}`, {
      method: init.method,
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
    });
    const body: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      const parsed = errorSchema.safeParse(body);
      const code = parsed.success ? parsed.data.error.code : "http_error";
      const message = parsed.success ? parsed.data.error.message : `HTTP ${res.status}`;
      throw new AscentError(`Ascent ${init.method} ${path} failed: ${message}`, res.status, code);
    }
    return body;
  }

  return {
    async createCharge({ orderId, amountCents, description }) {
      const body = { amount_cents: amountCents, description: description.slice(0, 140), external_id: orderId, method: "pix", expires_in: PIX_VALIDITY_SECONDS };
      return toCharge(await call("/charges", { method: "POST", body, idempotencyKey: orderId }));
    },
    async getCharge(chargeId) {
      return toCharge(await call(`/charges/${encodeURIComponent(chargeId)}`, { method: "GET" }));
    },
    async refund({ chargeId, orderId, reason }) {
      const r = refundSchema.parse(
        await call(`/charges/${encodeURIComponent(chargeId)}/refunds`, { method: "POST", body: { reason: reason.slice(0, 140) }, idempotencyKey: `refund-${orderId}` }),
      );
      return { id: r.id, status: r.status };
    },
    async simulate(chargeId, status) {
      if (!options.apiKey.startsWith("asc_test_")) throw new Error("simulate is only allowed with a test key, never live");
      return toCharge(await call(`/charges/${encodeURIComponent(chargeId)}/simulate`, { method: "POST", body: { status } }));
    },
  };
}
