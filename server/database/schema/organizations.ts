import { bigserial, index, pgEnum, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";

export const organizations = pgTable("organizations", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  name: varchar("name").notNull(),
  logo: text("logo"),
  description: text("description"),
  sector_id: bigserial("sector_id", { mode: "number" }).notNull(),
  email: varchar("email"),
  phone: varchar("phone"),
  fiscal_year_end: varchar("fiscal_year_end", { length: 10 }).notNull(),
  fiscal_month_end: varchar("fiscal_month_end", { length: 10 }).notNull(),
  fiscal_month_start: varchar("fiscal_month_start", { length: 10 }).notNull(),
  fiscal_year_start: varchar("fiscal_year_start", { length: 10 }).notNull(),
  timezone_id: bigserial("timezone_id", { mode: "number" }).notNull(),
  user_id: bigserial("user_id", { mode: "number" }).notNull(),
  country_id: bigserial("country_id", { mode: "number" }).notNull(),
  currency_id: bigserial("currency_id", { mode: "number" }).notNull(),
  created_at: timestamp("created_at").defaultNow(),
  updated_at: timestamp("updated_at").defaultNow(),
  deleted_at: timestamp("deleted_at")
}, (table) => [
  index("user_id").on(table.user_id),
]);

export type Organization = typeof organizations.$inferSelect;
export type NewOrganization = typeof organizations.$inferInsert;