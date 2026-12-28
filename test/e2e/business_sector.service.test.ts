import "dotenv/config"
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Pool } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import businessSectorService, { initialBusinessSectors } from "../../server/services/business_sector.service"
import { db } from "../../server/database";
import { businessSectors } from "../../server/database/schema";
import { dropTablesAndTypes } from "../../server/utils/migration";


const pool = new Pool({
  host: process.env.PG_TEST_HOST,
  port: Number(process.env.PG_TEST_PORT),
  user: process.env.PG_TEST_USER,
  password: process.env.PG_TEST_PASSWORD,
  database: process.env.PG_TEST_DB,
})

describe("Business Sector Service", () => {
    beforeAll(async () => {
        await migrate(drizzle({ client: pool }), { migrationsFolder: './server/database/migrations', migrationsTable: '__drizzle_migrations'})
    })
    beforeEach(async () => {
        await db.delete(businessSectors)
    })
    afterAll(async () => {
        await dropTablesAndTypes(pool)
        await pool.end()
    })

    describe("seed", () => {
        it("should insert every sector with comma separated examples", async () => {
            expect(await businessSectorService.seed()).toBe(initialBusinessSectors.length)

            const result = await db.query.businessSectors.findFirst({ where: { name: "Agriculture" } })

            expect(result?.description).toBe("Crops, Livestock, Fisheries, Forestry")
            expect(await db.$count(businessSectors)).toBe(initialBusinessSectors.length)
        })
        it("should not insert duplicates when run again", async () => {
            await businessSectorService.seed()

            expect(await businessSectorService.seed()).toBe(0)
            expect(await db.$count(businessSectors)).toBe(initialBusinessSectors.length)
        })
        it("should only insert the missing sectors", async () => {
            await businessSectorService.seed(initialBusinessSectors.slice(0, 2))

            expect(await businessSectorService.seed()).toBe(initialBusinessSectors.length - 2)
            expect(await db.$count(businessSectors)).toBe(initialBusinessSectors.length)
        })
        it("should insert nothing when one of the rows is invalid", async () => {
            const data = [{ name: "Agriculture", description: null }, { name: null as unknown as string, description: null }]

            await expect(businessSectorService.seed(data)).rejects.toThrow()
            expect(await db.$count(businessSectors)).toBe(0)
        })
    })
})
