import { describe, expect, it } from "vitest";
import { applyMargin, coversCost, isSellable, toCents } from "./pricing";

describe("toCents", () => {
  it("rounds a decimal BRL price to integer cents", () => {
    expect(toCents(12.345)).toBe(1235);
    expect(toCents(0.1 + 0.2)).toBe(30);
    expect(toCents(50)).toBe(5000);
  });
});

describe("applyMargin", () => {
  it("adds the margin and rounds up to end in 90 cents", () => {
    expect(applyMargin(1000, 0.3)).toBe(1390);
  });

  it("keeps a value that already ends in 90", () => {
    expect(applyMargin(1290, 0)).toBe(1290);
  });

  it("rounds up to the next real ending in 90 cents when past it", () => {
    expect(applyMargin(1350, 0)).toBe(1390);
    expect(applyMargin(1391, 0)).toBe(1490);
  });

  it("never sells below cost", () => {
    for (const cost of [1, 99, 100, 4321, 99999]) {
      expect(applyMargin(cost, 0.3)).toBeGreaterThanOrEqual(cost);
    }
  });
});

describe("isSellable", () => {
  it("accepts prices up to the max and rejects above it", () => {
    expect(isSellable(100000, 100000)).toBe(true);
    expect(isSellable(100001, 100000)).toBe(false);
  });

  it("rejects non-positive prices", () => {
    expect(isSellable(0, 100000)).toBe(false);
  });
});

describe("coversCost", () => {
  it("accepts a price that keeps at least half of the margin over the cost", () => {
    // 30% margin → at least 15% over cost: 5000 * 1.15 = 5750.
    expect(coversCost(5750, 5000, 0.3)).toBe(true);
    expect(coversCost(6590, 5600, 0.3)).toBe(true);
  });
  it("refuses a price that would eat most of the margin or lose money", () => {
    expect(coversCost(5749, 5000, 0.3)).toBe(false);
    expect(coversCost(6590, 6000, 0.3)).toBe(false);
  });
});
