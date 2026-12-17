import { beforeEach, describe, expect, it } from "vitest";
import { createTestListing, createTestUser, resetTestDb } from "../../../tests/db";
import { db } from "./client";
import { orders } from "./schema";

const order = (status: "pending_payment" | "expired" | "delivered") => ({
  userId: "user_a",
  listingId: 1,
  game: "valorant" as const,
  title: "Conta 1",
  priceCents: 6590,
  costCents: 5000,
  status,
});

describe("orders_active_listing index", () => {
  beforeEach(async () => {
    await resetTestDb();
    await createTestUser("user_a");
    await createTestListing(1);
  });

  it("rejects a second active order on the same listing", async () => {
    await db().insert(orders).values(order("pending_payment"));
    await expect(db().insert(orders).values(order("pending_payment"))).rejects.toThrow();
  });

  it("allows a new order once the previous one expired", async () => {
    await db().insert(orders).values(order("expired"));
    await expect(db().insert(orders).values(order("pending_payment"))).resolves.toBeDefined();
  });
});
