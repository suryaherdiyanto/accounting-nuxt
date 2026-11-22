import { bigint, bigserial, decimal, index, pgEnum, pgTable, timestamp, unique, varchar } from "drizzle-orm/pg-core";

export const accountTypeEnums = pgEnum("account_type", ["Assets", "Liabilities", "Equity", "Income", "Expenses"])

export const chartOfAccounts = pgTable("chart_of_accounts", {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    name: varchar("name").notNull(),
    code: varchar("code").notNull(),
    account_type: accountTypeEnums("account_type").notNull(),
    balance_iso: bigint("balance_iso", { mode: "number" }).notNull().default(0),
    balance: decimal("balance", { mode: "number" }).notNull().default(0),
    user_id: bigint("user_id", { mode: "number" }).notNull(),
    created_at: timestamp("created_at").notNull().defaultNow(),
    updated_at: timestamp("updated_at").notNull().defaultNow(),
    deleted_at: timestamp("deleted_at"),
}, (table) => [
    index("idx_user_id_account_type").on(table.user_id, table.account_type),
    unique("uniq_user_id_code").on(table.user_id, table.code)
])

export type ChartOfAccount = typeof chartOfAccounts.$inferSelect
export type NewChartOfAccountInsert = typeof chartOfAccounts.$inferInsert