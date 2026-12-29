import { isNull } from "drizzle-orm";
import { bigint, bigserial, boolean, index, numeric, pgEnum, pgTable, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/pg-core";

export const productType = pgEnum("product_type", ["physical", "digital", "service"]);

export const products = pgTable("products", {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    sku: varchar("sku", { length: 100 }),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    productType: productType("product_type").notNull(),
    cost_price: numeric("cost_price", { mode: "number", precision: 12, scale: 2 }).notNull(),
    cost_price_iso: bigint("cost_price_iso", { mode: "number" }).notNull(),
    selling_price: numeric("selling_price", { mode: "number", precision: 12, scale: 2 }).notNull(),
    selling_price_iso: bigint("selling_price_iso", { mode: "number" }).notNull(),
    filemanagerId: bigint("filemanager_id", { mode: "number" }),
    organizationId: bigint("organization_id", { mode: "number" }).notNull(),
    include_tax: boolean("include_tax").default(false),
    created_at: timestamp("created_at").defaultNow(),
    updated_at: timestamp("updated_at").defaultNow(),
    deleted_at: timestamp("deleted_at"),
}, (table) => [
    index("idx_products_organization_id_sku").on(table.organizationId, table.sku),
    // Partial, so the SKU of a soft-deleted product can be used again
    uniqueIndex("uniq_products_organization_id_sku").on(table.organizationId, table.sku).where(isNull(table.deleted_at))
]);

export type Product = typeof products.$inferSelect
export type NewProduct = typeof products.$inferInsert