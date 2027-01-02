CREATE TABLE "categories_products" (
	"id" bigserial PRIMARY KEY,
	"category_id" bigint NOT NULL,
	"product_id" bigint NOT NULL
);
--> statement-breakpoint
DROP INDEX "idx_products_organization_id_sku";--> statement-breakpoint
DROP INDEX "uniq_products_organization_id_sku";--> statement-breakpoint
ALTER TABLE "products" DROP COLUMN "sku";--> statement-breakpoint
CREATE INDEX "idx_products_organization_id" ON "products" ("organization_id");