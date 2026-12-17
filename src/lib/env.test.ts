import { describe, expect, it } from "vitest";
import { parseServerEnv } from "./env";

function without(source: Record<string, string>, ...keys: string[]): Record<string, string> {
  const copy = { ...source };
  for (const key of keys) delete copy[key];
  return copy;
}

const complete: Record<string, string> = {
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
  DATABASE_URL: "postgresql://u:p@localhost:5433/inject",
  BETTER_AUTH_URL: "http://localhost:3000",
  BETTER_AUTH_SECRET: "x".repeat(44),
  LZT_API_BASE_URL: "https://api.lzt.market",
  LZT_API_TOKEN: "token",
  LZT_BALANCE_ID: "",
  LZT_USE_FIXTURES: "false",
  ASCENT_API_BASE_URL: "https://onlyascent.com/api/v1",
  ASCENT_API_KEY: "asc_test_abc",
  ASCENT_WEBHOOK_SECRET: "whsec",
  MARGIN_VALORANT: "0.30",
  MARGIN_STEAM: "0.25",
  MARGIN_FORTNITE: "0.4",
  CREDENTIALS_KEY: Buffer.alloc(32, 1).toString("base64"),
  CRON_SECRET: "c".repeat(64),
};

describe("parseServerEnv", () => {
  it("parses margins as numbers per game", () => {
    const env = parseServerEnv(complete);
    expect(env.margins).toEqual({ valorant: 0.3, steam: 0.25, fortnite: 0.4 });
  });

  it("defaults MAX_PRICE_CENTS to the Ascent limit of 100000", () => {
    expect(parseServerEnv(complete).maxPriceCents).toBe(100000);
  });

  it("treats an empty LZT_BALANCE_ID as absent", () => {
    expect(parseServerEnv(complete).lzt.balanceId).toBeNull();
  });

  it("parses LZT_USE_FIXTURES as a boolean", () => {
    expect(parseServerEnv({ ...complete, LZT_USE_FIXTURES: "true" }).lzt.useFixtures).toBe(true);
    expect(parseServerEnv(complete).lzt.useFixtures).toBe(false);
  });

  it("names every missing required key in the error", () => {
    expect(() => parseServerEnv(without(complete, "DATABASE_URL", "ASCENT_WEBHOOK_SECRET"))).toThrow(/DATABASE_URL[\s\S]*ASCENT_WEBHOOK_SECRET|ASCENT_WEBHOOK_SECRET[\s\S]*DATABASE_URL/);
  });

  it("rejects a CREDENTIALS_KEY that is not 32 bytes", () => {
    expect(() => parseServerEnv({ ...complete, CREDENTIALS_KEY: "c2hvcnQ=" })).toThrow(/CREDENTIALS_KEY/);
  });

  it("derives live mode from the Ascent key prefix", () => {
    expect(parseServerEnv(complete).ascent.liveMode).toBe(false);
    expect(parseServerEnv({ ...complete, ASCENT_API_KEY: "asc_live_x" }).ascent.liveMode).toBe(true);
  });

  it("does not require the LZT token when fixtures are on", () => {
    expect(() => parseServerEnv({ ...without(complete, "LZT_API_TOKEN"), LZT_USE_FIXTURES: "true" })).not.toThrow();
  });
});
