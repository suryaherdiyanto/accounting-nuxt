import { bigserial, pgTable, real, timestamp, varchar } from "drizzle-orm/pg-core";

export const timezones = pgTable("timezones", {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    name: varchar("name", { length: 100 }),
    utcOffset: real("utc_offset"),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow()
});

export type Timezone = typeof timezones.$inferSelect
export type NewTimezone = typeof timezones.$inferInsert
