import { isNull } from "drizzle-orm";
import { bigint, bigserial, decimal, index, pgEnum, pgTable, timestamp, unique, uniqueIndex, varchar } from "drizzle-orm/pg-core";

export const accountTypeEnums = pgEnum("account_type", ["Assets", "Liabilities", "Equity", "Income", "Expenses"])

export const chartOfAccounts = pgTable("chart_of_accounts", {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    name: varchar("name").notNull(),
    code: varchar("code").notNull(),
    accountType: accountTypeEnums("account_type").notNull(),
    balanceIso: bigint("balance_iso", { mode: "number" }).notNull().default(0),
    balance: decimal("balance", { mode: "number" }).notNull().default(0),
    organizationId: bigint("organization_id", { mode: "number" }).notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at"),
}, (table) => [
    index("idx_organization_id_account_type").on(table.organizationId, table.accountType),
    uniqueIndex("uniq_organization_id_code").on(table.organizationId, table.code).where(isNull(table.deletedAt))
])

export type ChartOfAccount = typeof chartOfAccounts.$inferSelect
export type NewChartOfAccount = typeof chartOfAccounts.$inferInsert