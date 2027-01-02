import { bigint, bigserial, index, numeric, pgTable, timestamp, varchar } from "drizzle-orm/pg-core";

export const variationOptions = pgTable("variation_options", {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    variationId: bigint("variation_id", { mode: "number" }),
    name: varchar("name", { length: 255 }),
    value: varchar("value", { length: 255 }),
    price: numeric("price", { precision: 12, scale: 2 }),
    priceIso: bigint("price_iso", { mode: "number" }),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow()
}, (table) => [
    index("idx_variation_options_variation_id").on(table.variationId)
])

export type VariationOption = typeof variationOptions.$inferSelect;
export type NewVariationOption = typeof variationOptions.$inferInsert;