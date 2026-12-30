CREATE TYPE "product_type" AS ENUM('physical', 'digital', 'service');--> statement-breakpoint
CREATE TABLE "customers" (
	"id" bigserial PRIMARY KEY,
	"name" varchar(255) NOT NULL,
	"phone" varchar(30) NOT NULL,
	"email" varchar(255),
	"address" text,
	"organization_id" bigserial,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" bigserial PRIMARY KEY,
	"sku" varchar(100),
	"name" varchar(255) NOT NULL,
	"description" text,
	"product_type" "product_type" NOT NULL,
	"cost_price" numeric(12,2) NOT NULL,
	"cost_price_iso" bigint,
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
CREATE TABLE "vendors" (
	"id" bigserial PRIMARY KEY,
	"name" varchar(255) NOT NULL,
	"phone" varchar(30) NOT NULL,
	"email" varchar(255),
	"address" text,
	"organization_id" bigint NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"deleted_at" timestamp
);
--> statement-breakpoint
ALTER TABLE "chart_of_accounts" DROP CONSTRAINT "uniq_organization_id_code";--> statement-breakpoint
CREATE UNIQUE INDEX "uniq_organization_id_code" ON "chart_of_accounts" ("organization_id","code") WHERE ("deleted_at" is null);--> statement-breakpoint
CREATE INDEX "idx_customers_organization_id" ON "customers" ("organization_id");--> statement-breakpoint
CREATE INDEX "idx_products_organization_id_sku" ON "products" ("organization_id","sku");--> statement-breakpoint
CREATE UNIQUE INDEX "uniq_products_organization_id_sku" ON "products" ("organization_id","sku") WHERE ("deleted_at" is null);--> statement-breakpoint
CREATE INDEX "idx_vendors_organization_id" ON "vendors" ("organization_id");