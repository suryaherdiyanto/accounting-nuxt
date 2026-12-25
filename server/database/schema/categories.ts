import { bigint, bigserial, index, pgTable, unique, varchar } from "drizzle-orm/pg-core";

export const category = pgTable("categories", {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    name: varchar("name", { length: 50 }).notNull(),
    slug: varchar("slug", { length: 50 }).notNull(),
    description: varchar("description", { length: 255 }),
    userId: bigint("user_id", { mode: "number" }).notNull()
}, (table) => [
    unique("uniq_user_id_name").on(table.userId, table.name),
    index("idx_user_id").on(table.userId)
])

export type NewCategory = typeof category.$inferInsert
export type Category = typeof category.$inferSelect
