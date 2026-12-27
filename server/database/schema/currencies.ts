
import { bigserial, pgTable, timestamp, varchar } from "drizzle-orm/pg-core";

export const currency = pgTable("countries", {
    id: bigserial("id", { mode: "number"}).primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    code: varchar("code_iso", { length: 5 }).notNull(),
    symbol: varchar("symbol", { length: 5 }).notNull(),
    created_at: timestamp("created_at").notNull().defaultNow(),
    updated_at: timestamp("created_at").notNull().defaultNow()
})

export const Currency = currency.$inferSelect
export const Newcurrency = currency.$inferInsert