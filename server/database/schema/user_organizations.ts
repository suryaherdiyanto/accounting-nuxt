import { bigint, pgTable, primaryKey } from "drizzle-orm/pg-core";

// Members of an organization, its owner is on `organizations.user_id`
export const usersOrganizations = pgTable("users_organizations", {
    userId: bigint("user_id", { mode: "number" }).notNull(),
    organizationId: bigint("organization_id", { mode: "number" }).notNull(),
}, (table) => [
    primaryKey({ columns: [table.userId, table.organizationId] })
]);

export type UserOrganization = typeof usersOrganizations.$inferSelect
export type NewUserOrganization = typeof usersOrganizations.$inferInsert
