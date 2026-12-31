import "dotenv/config"
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Pool } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import currencyService, { initialCurrencies } from "../../server/services/currency.service"
import { db } from "../../server/database";
import { currencies } from "../../server/database/schema";
import { dropTablesAndTypes } from "../../server/utils/migration";


const pool = new Pool({
  host: process.env.PG_TEST_HOST,
  port: Number(process.env.PG_TEST_PORT),
  user: process.env.PG_TEST_USER,
  password: process.env.PG_TEST_PASSWORD,
  database: process.env.PG_TEST_DB,
})

describe("Currency Service", () => {
    beforeAll(async () => {
        await migrate(drizzle({ client: pool }), { migrationsFolder: './server/database/migrations', migrationsTable: '__drizzle_migrations'})
    })
    beforeEach(async () => {
        await db.delete(currencies)
    })
    afterAll(async () => {
        await dropTablesAndTypes(pool)
        await pool.end()
    })

    describe("getById", () => {
        it("should return the code and symbol of the currency", async () => {
            await currencyService.seed()
            const currency = await db.query.currencies.findFirst({ where: { code: "CAD" } })

            expect(await currencyService.getById(currency!.id)).toEqual({ code: "CAD", symbol: "$" })
        })
        it("should be null when the currency does not exist", async () => {
            expect(await currencyService.getById(99999)).toBeNull()
        })
    })

    describe("seed", () => {
        it("should insert every currency using the native symbol", async () => {
            expect(await currencyService.seed()).toBe(initialCurrencies.length)

            const result = await db.query.currencies.findFirst({ where: { code: "CAD" } })

            expect(result?.name).toBe("Canadian Dollar")
            expect(result?.symbol).toBe("$")
            expect(await db.$count(currencies)).toBe(initialCurrencies.length)
        })
        it("should not insert duplicates when run again", async () => {
            await currencyService.seed()

            expect(await currencyService.seed()).toBe(0)
            expect(await db.$count(currencies)).toBe(initialCurrencies.length)
        })
        it("should only insert the missing currencies", async () => {
            await currencyService.seed(initialCurrencies.slice(0, 2))

            expect(await currencyService.seed()).toBe(initialCurrencies.length - 2)
            expect(await db.$count(currencies)).toBe(initialCurrencies.length)
        })
        it("should insert nothing when one of the rows is invalid", async () => {
            const data = [{ name: "Rupiah", code: "IDR", symbol: "Rp" }, { name: "Invalid", code: "XXX", symbol: "TOOLONG" }]

            await expect(currencyService.seed(data)).rejects.toThrow()
            expect(await db.$count(currencies)).toBe(0)
        })
    })
})
