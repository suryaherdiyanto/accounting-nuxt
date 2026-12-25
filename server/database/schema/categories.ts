import { isNull } from "drizzle-orm";
import { bigint, bigserial, index, pgTable, timestamp, uniqueIndex, varchar } from "drizzle-orm/pg-core";

export const category = pgTable("categories", {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    name: varchar("name", { length: 50 }).notNull(),
    slug: varchar("slug", { length: 50 }).notNull(),
    description: varchar("description", { length: 255 }),
    userId: bigint("user_id", { mode: "number" }).notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at")
}, (table) => [
    // Partial, so the name of a soft-deleted category can be used again
    uniqueIndex("uniq_user_id_name").on(table.userId, table.name).where(isNull(table.deletedAt)),
    index("idx_user_id").on(table.userId)
])

export type NewCategory = typeof category.$inferInsert
export type Category = typeof category.$inferSelect
