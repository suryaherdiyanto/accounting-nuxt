import { isNull } from "drizzle-orm";
import { bigint, bigserial, decimal, index, pgEnum, pgTable, timestamp, unique, uniqueIndex, varchar } from "drizzle-orm/pg-core";

export const accountTypeEnums = pgEnum("account_type", ["Assets", "Liabilities", "Equity", "Income", "Expenses"])

export const chartOfAccounts = pgTable("chart_of_accounts", {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    name: varchar("name").notNull(),
    code: varchar("code").notNull(),
    account_type: accountTypeEnums("account_type").notNull(),
    balance_iso: bigint("balance_iso", { mode: "number" }).notNull().default(0),
    balance: decimal("balance", { mode: "number" }).notNull().default(0),
    organization_id: bigint("organization_id", { mode: "number" }).notNull(),
    created_at: timestamp("created_at").notNull().defaultNow(),
    updated_at: timestamp("updated_at").notNull().defaultNow(),
    deleted_at: timestamp("deleted_at"),
}, (table) => [
    index("idx_organization_id_account_type").on(table.organization_id, table.account_type),
    uniqueIndex("uniq_organization_id_code").on(table.organization_id, table.code).where(isNull(table.deleted_at))
])

export type ChartOfAccount = typeof chartOfAccounts.$inferSelect
export type NewChartOfAccount = typeof chartOfAccounts.$inferInsert