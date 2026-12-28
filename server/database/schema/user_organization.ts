import { bigserial, pgTable } from "drizzle-orm/pg-core";

export const usersOrganizations = pgTable("users_organizations", {
    user_id: bigserial("user_id", { mode: "number" }).notNull(),
    organization_id: bigserial("organization_id", { mode: "number" }).notNull(),
});

export type UserOrganization = typeof usersOrganizations.$inferSelect
export type NewUserOrganization = typeof usersOrganizations.$inferInsert