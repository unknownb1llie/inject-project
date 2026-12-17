import { sql } from "drizzle-orm";
import { db } from "@/server/db/client";
import { listings, user } from "@/server/db/schema";
import type { Game } from "@/server/db/schema";

export async function resetTestDb(): Promise<void> {
  await db().execute(
    sql`truncate table webhook_events, order_credentials, orders, listings, session, account, verification, "user" restart identity cascade`,
  );
}

export async function createTestUser(id = "user_a"): Promise<string> {
  await db().insert(user).values({ id, name: id, email: `${id}@test.local` });
  return id;
}

export async function createTestListing(
  itemId: number,
  overrides: Partial<{ game: Game; costCents: number; priceCents: number; available: boolean }> = {},
): Promise<number> {
  await db()
    .insert(listings)
    .values({
      itemId,
      game: overrides.game ?? "valorant",
      title: `Conta ${itemId}`,
      costCents: overrides.costCents ?? 5000,
      priceCents: overrides.priceCents ?? 6590,
      origin: "personal",
      attrs: { kind: "valorant", rank: 12, rankTitle: "Gold 1", rankType: "ranked", level: 80, skins: 20, agents: 15, knives: 1, region: "BR", vp: 0, inventoryValue: 0, skinIds: [] },
      available: overrides.available ?? true,
    });
  return itemId;
}
