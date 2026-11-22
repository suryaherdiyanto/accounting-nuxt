import "dotenv/config"
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import coaService from "../../server/services/coa.service"
import { db } from "../../server/database";
import { chartOfAccounts, users, type NewChartOfAccountInsert } from "../../server/database/schema";
import { dropTablesAndTypes } from "../../server/utils/migration";


const pool = new Pool({
  host: process.env.PG_TEST_HOST,
  port: Number(process.env.PG_TEST_PORT),
  user: process.env.PG_TEST_USER,
  password: process.env.PG_TEST_PASSWORD,
  database: process.env.PG_TEST_DB,
})
const initialAccounts: NewChartOfAccountInsert[] = [
    { code: "1000", name: "Kas", account_type: "Assets", user_id: 1 },
    { code: "1010", name: "Bank", account_type: "Assets", user_id: 1 },
    { code: "1020", name: "Piutang Usaha", account_type: "Assets", user_id: 1 },
    { code: "1030", name: "Piutang Lain-lain", account_type: "Assets", user_id: 1 },
    { code: "1040", name: "Persediaan Barang Dagang", account_type: "Assets", user_id: 1 },
    { code: "1050", name: "Uang Muka Pembelian", account_type: "Assets", user_id: 1 },
    { code: "1060", name: "Peralatan", account_type: "Assets", user_id: 1 },
    { code: "1070", name: "Akumulasi Penyusutan Peralatan", account_type: "Assets", user_id: 1 },
    { code: "2000", name: "Hutang Usaha", account_type: "Liabilities", user_id: 1 },
    { code: "2010", name: "Hutang Pajak", account_type: "Liabilities", user_id: 1 },
    { code: "2020", name: "Hutang Lain-lain", account_type: "Liabilities", user_id: 1 },
    { code: "2030", name: "Pendapatan Diterima di Muka", account_type: "Liabilities", user_id: 1 },
    { code: "2040", name: "PPN Penjualan", account_type: "Liabilities", user_id: 1 },
    { code: "2050", name: "PPN Pembelian", account_type: "Liabilities", user_id: 1 },
    { code: "3000", name: "Modal Pemilik", account_type: "Equity", user_id: 1 },
    { code: "3010", name: "Prive", account_type: "Equity", user_id: 1 },
    { code: "3020", name: "Laba Ditahan", account_type: "Equity", user_id: 1 },
    { code: "4000", name: "Pendapatan Usaha", account_type: "Income", user_id: 1 },
    { code: "4010", name: "Pendapatan Lain-lain", account_type: "Income", user_id: 1 },
    { code: "5000", name: "Beban Pokok Penjualan (HPP)", account_type: "Expenses", user_id: 1 },
    { code: "5010", name: "Beban Gaji & Upah", account_type: "Expenses", user_id: 1 },
    { code: "5020", name: "Beban Sewa", account_type: "Expenses", user_id: 1 },
    { code: "5030", name: "Beban Utilitas", account_type: "Expenses", user_id: 1 },
    { code: "5040", name: "Beban Transportasi", account_type: "Expenses", user_id: 1 },
    { code: "5050", name: "Beban Penyusutan", account_type: "Expenses", user_id: 1 },
    { code: "5060", name: "Beban Pajak", account_type: "Expenses", user_id: 1 },
    { code: "5070", name: "Beban Lain-lain", account_type: "Expenses", user_id: 1 },
]

describe("Chart of Account Service", () => {
    beforeAll(async () => {
		await migrate(drizzle({ client: pool }), { migrationsFolder: './server/database/migrations', migrationsTable: '__drizzle_migrations'})
        await db.insert(users).values({ email: "test@example.com" })
        await db.insert(chartOfAccounts).values(initialAccounts)
    })
    afterAll(async () => {
        await dropTablesAndTypes(pool)
		await pool.end()
    })

    describe("findById", () => {
        it("should find a chart of account by ID", async () => {
            const coa = await coaService.findById(3)

            expect(coa).not.toBeNull()
            expect(coa?.name).toBe("Piutang Usaha")
        })
    })
})