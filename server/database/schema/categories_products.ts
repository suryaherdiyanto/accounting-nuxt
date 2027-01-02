import { bigint, bigserial, pgTable } from "drizzle-orm/pg-core";


export const categoriesProducts = pgTable("categories_products", {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    categoryId: bigint("category_id", { mode: "number" }).notNull(),
    productId: bigint("product_id", { mode: "number" }).notNull(),
})