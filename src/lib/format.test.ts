import { describe, expect, it } from "vitest";
import { formatBRL, formatCount, parseGame } from "./format";

const plain = (s: string) => s.replace(/\u00a0/g, " ");

describe("formatBRL", () => {
  it("formats integer cents as Brazilian reais", () => {
    expect(plain(formatBRL(6590))).toBe("R$ 65,90");
    expect(plain(formatBRL(123456))).toBe("R$ 1.234,56");
    expect(plain(formatBRL(0))).toBe("R$ 0,00");
  });
});

describe("formatCount", () => {
  it("groups thousands the Brazilian way", () => {
    expect(formatCount(18775)).toBe("18.775");
  });
});

describe("parseGame", () => {
  it("accepts the three store games and nothing else", () => {
    expect(parseGame("valorant")).toBe("valorant");
    expect(parseGame("steam")).toBe("steam");
    expect(parseGame("fortnite")).toBe("fortnite");
    expect(parseGame("Valorant")).toBeNull();
    expect(parseGame("lol")).toBeNull();
  });
});
