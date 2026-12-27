import { bigserial, pgTable, timestamp, varchar } from "drizzle-orm/pg-core";

export const country = pgTable("countries", {
    id: bigserial("id", { mode: "number"}).primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    code_iso: varchar("code_iso", { length: 3 }).notNull(),
    created_at: timestamp("created_at").notNull().defaultNow(),
    updated_at: timestamp("created_at").notNull().defaultNow()
})

export const Country = country.$inferSelect
export const NewCountry = country.$inferInsert