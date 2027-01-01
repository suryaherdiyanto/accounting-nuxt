import { bigserial, index, pgEnum, pgTable, smallint, text, timestamp, varchar } from "drizzle-orm/pg-core";

export const organizations = pgTable("organizations", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  name: varchar("name").notNull(),
  logo: text("logo"),
  description: text("description"),
  sectorId: bigserial("sector_id", { mode: "number" }).notNull(),
  email: varchar("email"),
  phone: varchar("phone"),
  fiscalDate: smallint("fiscal_date").notNull(),
  fiscalMonth: smallint("fiscal_month").notNull(),
  timezoneId: bigserial("timezone_id", { mode: "number" }).notNull(),
  userId: bigserial("user_id", { mode: "number" }).notNull(),
  countryId: bigserial("country_id", { mode: "number" }).notNull(),
  currencyId: bigserial("currency_id", { mode: "number" }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  deletedAt: timestamp("deleted_at")
}, (table) => [
  index("user_id").on(table.userId),
]);

export type Organization = typeof organizations.$inferSelect;
export type NewOrganization = typeof organizations.$inferInsert;