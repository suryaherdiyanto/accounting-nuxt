ALTER TABLE "organizations" ADD COLUMN "email" varchar;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "phone" varchar;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "timezone" varchar NOT NULL;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "user_id" bigserial;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "country_id" bigserial;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "currency_id" bigserial;--> statement-breakpoint
CREATE INDEX "user_id" ON "organizations" ("user_id");