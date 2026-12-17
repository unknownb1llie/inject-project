import { describe, expect, it } from "vitest";
import { lztItem } from "../../../tests/fakes";
import type { LztClient } from "./client";
import { withDryRunPurchases } from "./dry-run";

describe("withDryRunPurchases", () => {
  const real: LztClient & { bought: number[] } = {
    bought: [],
    async search() {
      return { items: [lztItem(1)], nextCursor: null };
    },
    async getItem(id) {
      return lztItem(id);
    },
    async fastBuy(id) {
      real.bought.push(id);
      return { kind: "ok", login: "real", password: "real" };
    },
  };

  it("never calls the real fast-buy and returns demo credentials", async () => {
    const client = withDryRunPurchases(real);
    expect(await client.fastBuy(42, 10)).toEqual({ kind: "ok", login: "demo_42", password: "demo-pass-42" });
    expect(real.bought).toEqual([]);
  });

  it("keeps real catalog reads", async () => {
    const client = withDryRunPurchases(real);
    expect((await client.getItem(7))?.item_id).toBe(7);
    expect((await client.search("valorant", { cursor: null, maxCostCents: 1000 })).items).toHaveLength(1);
  });
});
