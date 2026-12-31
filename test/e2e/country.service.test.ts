import "dotenv/config"
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Pool } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import countryService, { initialCountries } from "../../server/services/country.service"
import { db } from "../../server/database";
import { countries } from "../../server/database/schema";
import { dropTablesAndTypes } from "../../server/utils/migration";


const pool = new Pool({
  host: process.env.PG_TEST_HOST,
  port: Number(process.env.PG_TEST_PORT),
  user: process.env.PG_TEST_USER,
  password: process.env.PG_TEST_PASSWORD,
  database: process.env.PG_TEST_DB,
})

describe("Country Service", () => {
    beforeAll(async () => {
        await migrate(drizzle({ client: pool }), { migrationsFolder: './server/database/migrations', migrationsTable: '__drizzle_migrations'})
    })
    beforeEach(async () => {
        await db.delete(countries)
    })
    afterAll(async () => {
        await dropTablesAndTypes(pool)
        await pool.end()
    })

    describe("getDialCodes", () => {
        it("should list each dial code once, leaving out the empty ones", async () => {
            await db.insert(countries).values([
                { name: "United States", codeIso: "US", dialCode: "+1" },
                { name: "Indonesia", codeIso: "ID", dialCode: "+62" },
                { name: "Canada", codeIso: "CA", dialCode: "+1" },
                { name: "Unknown", codeIso: "XX", dialCode: "" },
            ])

            expect(await countryService.getDialCodes()).toEqual([
                { dialCode: "+1", name: "Canada, United States" },
                { dialCode: "+62", name: "Indonesia" },
            ])
        })
        it("should be empty when there are no countries", async () => {
            expect(await countryService.getDialCodes()).toEqual([])
        })
    })

    describe("getDialCode", () => {
        it("should return the dial code of the country", async () => {
            await countryService.seed()
            const country = await db.query.countries.findFirst({ where: { codeIso: "ID" } })

            expect(await countryService.getDialCode(country!.id)).toBe("+62")
        })
        it("should be empty when the country does not exist", async () => {
            expect(await countryService.getDialCode(99999)).toBe("")
        })
    })

    describe("seed", () => {
        it("should insert every country from the json source", async () => {
            expect(await countryService.seed()).toBe(initialCountries.length)

            const result = await db.query.countries.findFirst({ where: { codeIso: "ID" } })

            expect(result?.name).toBe("Indonesia")
            expect(result?.dialCode).toBe("+62")
            expect(await db.$count(countries)).toBe(initialCountries.length)
        })
        it("should not insert duplicates when run again", async () => {
            await countryService.seed()

            expect(await countryService.seed()).toBe(0)
            expect(await db.$count(countries)).toBe(initialCountries.length)
        })
        it("should only insert the missing countries", async () => {
            await countryService.seed(initialCountries.slice(0, 2))

            expect(await countryService.seed()).toBe(initialCountries.length - 2)
            expect(await db.$count(countries)).toBe(initialCountries.length)
        })
        it("should fill in the empty dial codes and keep the others", async () => {
            await db.insert(countries).values([
                { name: "Indonesia", codeIso: "ID", dialCode: "" },
                { name: "Japan", codeIso: "JP", dialCode: "+0" },
            ])

            expect(await countryService.seed()).toBe(initialCountries.length - 1)
            expect((await db.query.countries.findFirst({ where: { codeIso: "ID" } }))?.dialCode).toBe("+62")
            expect((await db.query.countries.findFirst({ where: { codeIso: "JP" } }))?.dialCode).toBe("+0")
            expect(await db.$count(countries)).toBe(initialCountries.length)
        })
        it("should insert nothing when one of the rows is invalid", async () => {
            const data = [{ name: "Indonesia", codeIso: "ID", dialCode: "+62" }, { name: "Invalid", codeIso: "TOOLONG", dialCode: "+1" }]

            await expect(countryService.seed(data)).rejects.toThrow()
            expect(await db.$count(countries)).toBe(0)
        })
    })
})
