import "dotenv/config"
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Pool } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import timezoneService, { initialTimezones } from "../../server/services/timezone.service"
import { db } from "../../server/database";
import { timezones } from "../../server/database/schema";
import { dropTablesAndTypes } from "../../server/utils/migration";


const pool = new Pool({
  host: process.env.PG_TEST_HOST,
  port: Number(process.env.PG_TEST_PORT),
  user: process.env.PG_TEST_USER,
  password: process.env.PG_TEST_PASSWORD,
  database: process.env.PG_TEST_DB,
})

describe("Timezone Service", () => {
    beforeAll(async () => {
        await migrate(drizzle({ client: pool }), { migrationsFolder: './server/database/migrations', migrationsTable: '__drizzle_migrations'})
    })
    beforeEach(async () => {
        await db.delete(timezones)
    })
    afterAll(async () => {
        await dropTablesAndTypes(pool)
        await pool.end()
    })

    describe("seed", () => {
        it("should insert every timezone including fractional offsets", async () => {
            expect(await timezoneService.seed()).toBe(initialTimezones.length)

            const result = await db.query.timezones.findFirst({ where: { name: "Asia/Kathmandu" } })

            expect(result?.utc_offset).toBe(5.75)
            expect(await db.$count(timezones)).toBe(initialTimezones.length)
        })
        it("should not insert duplicates when run again", async () => {
            await timezoneService.seed()

            expect(await timezoneService.seed()).toBe(0)
            expect(await db.$count(timezones)).toBe(initialTimezones.length)
        })
        it("should only insert the missing timezones", async () => {
            await timezoneService.seed(initialTimezones.slice(0, 2))

            expect(await timezoneService.seed()).toBe(initialTimezones.length - 2)
            expect(await db.$count(timezones)).toBe(initialTimezones.length)
        })
        it("should insert nothing when one of the rows is invalid", async () => {
            const data = [{ name: "Asia/Jakarta", utc_offset: 7 }, { name: "a".repeat(101), utc_offset: 0 }]

            await expect(timezoneService.seed(data)).rejects.toThrow()
            expect(await db.$count(timezones)).toBe(0)
        })
    })
})
