/** Valorant Points gift cards, delivered by hand after the PIX is paid. */
export type GiftCard = { vp: number; referenceCents: number; priceCents: number };

/** Share of the reference price the buyer pays (30% off). */
const PRICE_SHARE_PERCENT = 70;

// Reference prices of the supplier the codes are bought from, in cents.
const REFERENCE: ReadonlyArray<readonly [vp: number, cents: number]> = [
  [475, 1890],
  [1000, 3890],
  [1475, 5780],
  [2050, 7590],
  [2525, 9480],
  [3050, 11480],
  [3650, 13290],
  [4650, 17180],
  [5350, 18990],
  [6825, 24770],
  [7400, 26580],
  [9000, 32280],
  [10000, 36170],
  [11000, 37990],
];

export const GIFT_CARDS: readonly GiftCard[] = REFERENCE.map(([vp, referenceCents]) => ({
  vp,
  referenceCents,
  priceCents: Math.round((referenceCents * PRICE_SHARE_PERCENT) / 100),
}));

export function findGiftCard(vp: number): GiftCard | null {
  return GIFT_CARDS.find((card) => card.vp === vp) ?? null;
}
