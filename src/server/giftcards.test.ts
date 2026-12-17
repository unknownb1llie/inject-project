import { describe, expect, it } from "vitest";
import { findGiftCard, GIFT_CARDS } from "./giftcards";

describe("gift cards", () => {
  it("sells every package 30% under the reference price, in whole cents", () => {
    expect(findGiftCard(475)).toEqual({ vp: 475, referenceCents: 1890, priceCents: 1323 });
    expect(findGiftCard(11000)).toEqual({ vp: 11000, referenceCents: 37990, priceCents: 26593 });
    for (const card of GIFT_CARDS) expect(Number.isInteger(card.priceCents)).toBe(true);
  });

  it("knows only the listed packages", () => {
    expect(findGiftCard(999)).toBeNull();
  });
});
