import { bigint, pgTable, primaryKey } from "drizzle-orm/pg-core";

// Members of an organization, its owner is on `organizations.user_id`
export const usersOrganizations = pgTable("users_organizations", {
    user_id: bigint("user_id", { mode: "number" }).notNull(),
    organization_id: bigint("organization_id", { mode: "number" }).notNull(),
}, (table) => [
    primaryKey({ columns: [table.user_id, table.organization_id] })
]);

export type UserOrganization = typeof usersOrganizations.$inferSelect
export type NewUserOrganization = typeof usersOrganizations.$inferInsert
