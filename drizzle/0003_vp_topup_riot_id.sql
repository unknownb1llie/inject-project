-- NOT VALID: gift card orders placed before this migration have no Riot ID; the rule applies to new rows.
ALTER TABLE "orders" DROP CONSTRAINT "orders_item";--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "riot_id" text;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_item" CHECK (("orders"."kind" = 'account' and "orders"."listing_id" is not null) or ("orders"."kind" = 'gift_card' and "orders"."gift_card_vp" is not null and "orders"."riot_id" is not null)) NOT VALID;