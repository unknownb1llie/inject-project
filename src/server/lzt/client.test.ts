import { describe, expect, it } from "vitest";
import { classifyBuyError, createHttpLztClient } from "./client";

type Call = { url: string; init: RequestInit | undefined };

function fakeFetch(status: number, body: unknown, calls: Call[] = []): typeof fetch {
  return async (input, init) => {
    calls.push({ url: String(input), init });
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  };
}

const base = { baseUrl: "https://api.lzt.test", token: "tok", balanceId: null, minSearchIntervalMs: 0 };

describe("classifyBuyError", () => {
  it("classifies known LZT purchase errors", () => {
    expect(classifyBuyError(["This item is sold."])).toBe("sold");
    expect(classifyBuyError(["retry_request"])).toBe("retry");
    expect(classifyBuyError(["You do not have enough money to buy this product. Top up your balance."])).toBe("no_balance");
    expect(classifyBuyError(["The price of the item has changed"])).toBe("price_changed");
    expect(classifyBuyError(["The ad was removed by the site administration and isn't visible in the search"])).toBe("sold");
    expect(classifyBuyError(["Something unexpected"])).toBe("error");
  });
});

describe("createHttpLztClient", () => {
  it("searches the game category in BRL with the safe origin filter and auth header", async () => {
    const calls: Call[] = [];
    const client = createHttpLztClient({ ...base, fetch: fakeFetch(200, { items: [], hasNextPage: false, nextCursor: null }, calls) });
    await client.search("valorant", { cursor: null, maxCostCents: 76900 });
    const url = new URL(calls[0].url);
    expect(url.pathname).toBe("/riot");
    expect(url.searchParams.get("currency")).toBe("brl");
    expect(url.searchParams.getAll("origin[]")).toEqual(["personal", "autoreg", "self_registration", "resale"]);
    expect(url.searchParams.get("pmax")).toBe("769");
    expect(new Headers(calls[0].init?.headers).get("authorization")).toBe("Bearer tok");
  });

  it("returns credentials on a successful fast-buy", async () => {
    const calls: Call[] = [];
    const client = createHttpLztClient({
      ...base,
      balanceId: "77",
      fetch: fakeFetch(200, { status: "ok", item: { item_id: 5, loginData: { login: "acc", password: "pw" }, emailLoginData: { login: "m@x.y", password: "mpw" } } }, calls),
    });
    const result = await client.fastBuy(5, 12.34);
    expect(result).toEqual({ kind: "ok", login: "acc", password: "pw", email: { login: "m@x.y", password: "mpw" } });
    expect(calls[0].url).toBe("https://api.lzt.test/5/fast-buy");
    expect(JSON.parse(String(calls[0].init?.body))).toEqual({ price: 12.34, balance_id: 77 });
  });

  it("maps a sold error response to kind sold", async () => {
    const client = createHttpLztClient({ ...base, fetch: fakeFetch(403, { errors: ["This item is sold."] }) });
    expect(await client.fastBuy(5, 1)).toEqual({ kind: "sold", message: "This item is sold." });
  });

  it("maps a network failure to kind error instead of throwing", async () => {
    const client = createHttpLztClient({ ...base, fetch: async () => { throw new TypeError("fetch failed"); } });
    expect((await client.fastBuy(5, 1)).kind).toBe("error");
  });

  it("returns null from getItem on 404", async () => {
    const client = createHttpLztClient({ ...base, fetch: fakeFetch(404, { errors: ["not found"] }) });
    expect(await client.getItem(5)).toBeNull();
  });
});
