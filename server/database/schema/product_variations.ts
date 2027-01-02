import { bigint, bigserial, index, pgTable, timestamp, varchar } from "drizzle-orm/pg-core";

export const productVariations = pgTable("product_variations", {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    sku: varchar("sku", { length: 255 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    productId: bigint("product_id", { mode: "number" }).notNull(),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow()
}, (table) => [
    index("idx_product_variations_product_id_sku").on(table.productId, table.sku)
])

export type ProductVariation = typeof productVariations.$inferSelect;
export type NewProductVariation = typeof productVariations.$inferInsert;
