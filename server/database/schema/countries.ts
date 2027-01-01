import { bigserial, pgTable, timestamp, varchar } from "drizzle-orm/pg-core";

export const countries = pgTable("countries", {
    id: bigserial("id", { mode: "number"}).primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    codeIso: varchar("code_iso", { length: 3 }).notNull(),
    dialCode: varchar("dial_code", { length: 10 }).notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow()
})

export type Country = typeof countries.$inferSelect
export type NewCountry = typeof countries.$inferInsert