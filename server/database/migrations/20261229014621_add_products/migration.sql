CREATE TYPE "product_type" AS ENUM('physical', 'digital', 'service');--> statement-breakpoint
CREATE TABLE "products" (
	"id" bigserial PRIMARY KEY,
	"sku" varchar(100),
	"name" varchar(255) NOT NULL,
	"description" text,
	"product_type" "product_type" NOT NULL,
	"cost_price" numeric(12,2) NOT NULL,
	"cost_price_iso" bigint NOT NULL,
	"selling_price" numeric(12,2) NOT NULL,
	"selling_price_iso" bigint NOT NULL,
	"filemanager_id" bigint,
	"organization_id" bigint NOT NULL,
	"include_tax" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE INDEX "idx_products_organization_id_sku" ON "products" ("organization_id","sku");--> statement-breakpoint
CREATE UNIQUE INDEX "uniq_products_organization_id_sku" ON "products" ("organization_id","sku") WHERE ("deleted_at" is null);