import { describe, expect, it } from "vitest";
import { FINAL_STATUSES } from "./order-status";

describe("FINAL_STATUSES", () => {
  it("keeps polling expired and canceled orders, since a late PIX can still be paid", () => {
    expect(FINAL_STATUSES.has("expired")).toBe(false);
    expect(FINAL_STATUSES.has("canceled")).toBe(false);
  });

  it("stops on delivered, refunded and needs_attention", () => {
    expect([...FINAL_STATUSES].sort()).toEqual(["delivered", "needs_attention", "refunded"]);
  });
});
