import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/* ── Better Auth core tables (names/columns must match better-auth's model) ── */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_id_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ── Store ── */

export const gameEnum = pgEnum("game", ["valorant", "steam", "fortnite"]);
export type Game = (typeof gameEnum.enumValues)[number];

export const listings = pgTable(
  "listings",
  {
    itemId: bigint("item_id", { mode: "number" }).primaryKey(),
    game: gameEnum("game").notNull(),
    title: text("title").notNull(),
    costCents: integer("cost_cents").notNull(),
    priceCents: integer("price_cents").notNull(),
    origin: text("origin").notNull(),
    guaranteeHours: integer("guarantee_hours").notNull().default(0),
    /** Game-specific stats, shape defined by `ListingAttrs` in the LZT mappers. */
    attrs: jsonb("attrs").notNull(),
    available: boolean("available").notNull().default(true),
    syncedAt: timestamp("synced_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("listings_game_available_price_idx").on(t.game, t.available, t.priceCents)],
);

export const orderStatusEnum = pgEnum("order_status", [
  "pending_payment",
  "paid",
  "purchasing",
  "delivered",
  "expired",
  "canceled",
  "refunding",
  "refunded",
  "needs_attention",
]);
export type OrderStatus = (typeof orderStatusEnum.enumValues)[number];

/** Statuses that hold a listing so nobody else can buy it. */
export const ACTIVE_ORDER_STATUSES = ["pending_payment", "paid", "purchasing", "delivered"] as const;

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    listingId: bigint("listing_id", { mode: "number" })
      .notNull()
      .references(() => listings.itemId, { onDelete: "restrict" }),
    game: gameEnum("game").notNull(),
    title: text("title").notNull(),
    priceCents: integer("price_cents").notNull(),
    costCents: integer("cost_cents").notNull(),
    status: orderStatusEnum("status").notNull().default("pending_payment"),
    ascentChargeId: text("ascent_charge_id").unique(),
    pixCopyPaste: text("pix_copy_paste"),
    pixQr: text("pix_qr"),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    failureReason: text("failure_reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("orders_user_created_idx").on(t.userId, t.createdAt),
    index("orders_status_updated_idx").on(t.status, t.updatedAt),
    uniqueIndex("orders_active_listing")
      .on(t.listingId)
      .where(sql`${t.status} in ('pending_payment', 'paid', 'purchasing', 'delivered')`),
  ],
);

export const orderCredentials = pgTable("order_credentials", {
  orderId: uuid("order_id")
    .primaryKey()
    .references(() => orders.id, { onDelete: "cascade" }),
  ciphertext: text("ciphertext").notNull(),
  iv: text("iv").notNull(),
  tag: text("tag").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const webhookEvents = pgTable("webhook_events", {
  eventId: text("event_id").primaryKey(),
  type: text("type").notNull(),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
});
