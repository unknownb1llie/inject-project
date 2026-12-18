import { randomBytes } from "node:crypto";
import type { AscentClient, AscentEvent, Charge } from "@/server/ascent/client";
import { db } from "@/server/db/client";
import type { FastBuyResult, LztClient } from "@/server/lzt/client";
import valorant from "@/server/lzt/fixtures/valorant.json";
import { lztItemSchema, type LztItem } from "@/server/lzt/schemas";
import type { MetaClient, MetaPurchase } from "@/server/meta/client";
import type { OrderDeps } from "@/server/orders/deps";

export function lztItem(itemId: number, priceBrl = 50, overrides: Record<string, unknown> = {}): LztItem {
  return lztItemSchema.parse({ ...valorant[0], item_id: itemId, price: priceBrl, item_origin: "personal", item_state: "active", price_currency: "brl", ...overrides });
}

export type FakeLzt = LztClient & { buys: number[]; buyPrices: number[]; items: Map<number, LztItem | null>; buyScript: FastBuyResult[] };

export function fakeLzt(): FakeLzt {
  const fake: FakeLzt = {
    buys: [],
    buyPrices: [],
    items: new Map(),
    buyScript: [],
    async search() {
      return { items: [], nextCursor: null };
    },
    async getItem(itemId) {
      const item = fake.items.get(itemId);
      return item === undefined ? lztItem(itemId) : item;
    },
    async fastBuy(itemId, price) {
      fake.buys.push(itemId);
      fake.buyPrices.push(price);
      return fake.buyScript.shift() ?? { kind: "ok", login: `login_${itemId}`, password: `pw_${itemId}` };
    },
  };
  return fake;
}

export type FakeAscent = AscentClient & {
  charges: Map<string, Charge & { orderId: string; amountCents: number }>;
  refunds: { chargeId: string; orderId: string }[];
  failNextCharge: boolean;
};

export function fakeAscent(): FakeAscent {
  let seq = 0;
  const fake: FakeAscent = {
    charges: new Map(),
    refunds: [],
    failNextCharge: false,
    async createCharge({ orderId, amountCents }) {
      if (fake.failNextCharge) {
        fake.failNextCharge = false;
        throw new Error("ascent down");
      }
      const id = `00000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
      const charge = { id, status: "pending" as const, pixCopyPaste: `pix-${orderId}`, pixQr: "data:image/png;base64,AA", expiresAt: new Date(Date.now() + 900_000), orderId, amountCents };
      fake.charges.set(id, charge);
      return charge;
    },
    async getCharge(chargeId) {
      const c = fake.charges.get(chargeId);
      if (!c) throw new Error("no charge");
      return c;
    },
    async refund({ chargeId, orderId }) {
      fake.refunds.push({ chargeId, orderId });
      return { id: `ref-${orderId}`, status: "completed" };
    },
    async simulate(chargeId, status) {
      const c = fake.charges.get(chargeId);
      if (!c) throw new Error("no charge");
      c.status = status;
      return c;
    },
  };
  return fake;
}

export type FakeMeta = MetaClient & { purchases: MetaPurchase[]; failNext: boolean };

export function fakeMeta(): FakeMeta {
  const fake: FakeMeta = {
    purchases: [],
    failNext: false,
    async sendPurchase(purchase) {
      if (fake.failNext) {
        fake.failNext = false;
        throw new Error("meta down");
      }
      fake.purchases.push(purchase);
    },
  };
  return fake;
}

export function testDeps(
  overrides: Partial<Omit<OrderDeps, "lzt" | "ascent">> = {},
): OrderDeps & { lzt: FakeLzt; ascent: FakeAscent } {
  return {
    db: db(),
    lzt: fakeLzt(),
    ascent: fakeAscent(),
    meta: null,
    credentialsKey: randomBytes(32),
    liveMode: false,
    pricing: { margins: { valorant: 0.3, steam: 0.3, fortnite: 0.3 }, maxPriceCents: 100000 },
    retryDelayMs: 0,
    maxBuyAttempts: 3,
    now: () => new Date(),
    ...overrides,
  };
}

export function event(type: string, chargeId: string, id = `evt_${Math.random().toString(36).slice(2)}`): AscentEvent {
  return { id, type, livemode: false, chargeId, externalId: null, amountCents: null };
}
