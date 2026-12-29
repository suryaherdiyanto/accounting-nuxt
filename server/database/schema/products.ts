import { isNull } from "drizzle-orm";
import { bigint, bigserial, boolean, index, integer, numeric, pgEnum, pgTable, text, timestamp, unique, uniqueIndex, varchar } from "drizzle-orm/pg-core";

export const productType = pgEnum("product_type", ["physical", "digital", "service"]);

export const products = pgTable("products", {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    sku: varchar("sku", { length: 100 }),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    productType: productType("product_type").notNull(),
    costPrice: numeric("cost_price", { mode: "number", precision: 12, scale: 2 }).notNull(),
    costPriceIso: bigint("cost_price_iso", { mode: "number" }),
    sellingPrice: numeric("selling_price", { mode: "number", precision: 12, scale: 2 }).notNull(),
    sellingPriceIso: bigint("selling_price_iso", { mode: "number" }).notNull(),
    filemanagerId: bigint("filemanager_id", { mode: "number" }),
    organizationId: bigint("organization_id", { mode: "number" }).notNull(),
    includeTax: boolean("include_tax").default(false),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
    deletedAt: timestamp("deleted_at"),
}, (table) => [
    index("idx_products_organization_id_sku").on(table.organizationId, table.sku),
    uniqueIndex("uniq_products_organization_id_sku").on(table.organizationId, table.sku).where(isNull(table.deletedAt))
]);

export type Product = typeof products.$inferSelect
export type NewProduct = typeof products.$inferInsert