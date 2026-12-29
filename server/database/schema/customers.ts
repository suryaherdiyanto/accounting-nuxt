import { bigint, bigserial, index, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";

export const customers = pgTable("customers", {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    phone: varchar("phone", { length: 30 }).notNull(),
    email: varchar("email", { length: 255 }),
    address: text("address"),
    organizationId: bigint("organization_id", { mode: "number" }).notNull(),
    created_at: timestamp("created_at").defaultNow(),
    updated_at: timestamp("updated_at").defaultNow(),
    deleted_at: timestamp("deleted_at"),
}, (table) => [
    index("idx_customers_organization_id").on(table.organizationId)
]);

export type Customer = typeof customers.$inferSelect
export type NewCustomer = typeof customers.$inferInsert