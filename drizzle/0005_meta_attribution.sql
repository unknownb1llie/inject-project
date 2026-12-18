ALTER TABLE "orders" ADD COLUMN "meta_fbp" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "meta_fbc" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "client_ip" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "client_user_agent" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "meta_purchase_sent_at" timestamp with time zone;