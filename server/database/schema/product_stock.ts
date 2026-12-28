import { bigserial, boolean, index, integer, pgEnum, pgTable, timestamp } from "drizzle-orm/pg-core";

export const productStockUnit = pgEnum("product_stock_unit", ["kilogram", "gram", "ton", "miligram", "box", "pair", "piece", "set", "dozen", "pack", "carton", "bottle", "liter", "mililiter", "meter", "gallon", "centimeter"]);

export const productStocks = pgTable("product_stocks", {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    productId: bigserial("product_id", { mode: "number" }).notNull(),
    unit: productStockUnit("unit").notNull(),
    stock: integer("stock").default(0),
    isLowStockAlert: boolean("is_low_stock_alert").default(false),
    isStockTracking: boolean("is_stock_tracking").default(false),
    created_at: timestamp("created_at").defaultNow(),
    updated_at: timestamp("updated_at").defaultNow(),
    deleted_at: timestamp("deleted_at"),
}, (table) => [
    index("idx_product_stocks_product_id_stock").on(table.productId, table.stock)
]);

export type ProductStock = typeof productStocks.$inferSelect
export type NewProductStock = typeof productStocks.$inferInsert