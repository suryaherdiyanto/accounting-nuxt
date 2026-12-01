import "dotenv/config"
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import coaService, { initialChartOfAccounts } from "../../server/services/coa.service"
import { db } from "../../server/database";
import { chartOfAccounts, users, type NewChartOfAccount } from "../../server/database/schema";
import { dropTablesAndTypes } from "../../server/utils/migration";


const pool = new Pool({
  host: process.env.PG_TEST_HOST,
  port: Number(process.env.PG_TEST_PORT),
  user: process.env.PG_TEST_USER,
  password: process.env.PG_TEST_PASSWORD,
  database: process.env.PG_TEST_DB,
})
const initialAccounts = initialChartOfAccounts.map(account => ({ ...account, user_id: 1 }))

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