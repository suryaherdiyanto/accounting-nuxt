import "dotenv/config"
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "../../server/database";
import { businessSectors, countries, currencies, organizations, timezones, users, usersOrganizations } from "../../server/database/schema";
import organizationService from "../../server/services/organization.service"
import { NotFoundError, ValidationError } from "../../server/utils/errors";
import { dropTablesAndTypes } from "../../server/utils/migration";

const pool = new Pool({
  host: process.env.PG_TEST_HOST,
  port: Number(process.env.PG_TEST_PORT),
  user: process.env.PG_TEST_USER,
  password: process.env.PG_TEST_PASSWORD,
  database: process.env.PG_TEST_DB,
})

const [owner, member, outsider] = [1, 2, 3]
const valid = { name: "Toko Maju", sector_id: 1, country_id: 1, currency_id: 1, timezone_id: 1, fiscal_month_start: "1", fiscal_year_start: 2026, fiscal_month_end: "12", fiscal_year_end: 2026 }
const names = (items: { name: string }[]) => items.map(item => item.name)

describe("Organization Service", () => {
    beforeAll(async () => {
        await migrate(drizzle({ client: pool }), { migrationsFolder: './server/database/migrations', migrationsTable: '__drizzle_migrations'})
        await db.insert(users).values([{ email: "owner@example.com" }, { email: "member@example.com" }, { email: "outsider@example.com" }])
        await db.insert(businessSectors).values({ name: "Retail" })
        await db.insert(countries).values({ name: "Indonesia", code_iso: "ID" })
        await db.insert(currencies).values({ name: "Rupiah", code: "IDR", symbol: "Rp" })
        await db.insert(timezones).values({ name: "Asia/Jakarta", utc_offset: 7 })
    })
    afterAll(async () => {
        await dropTablesAndTypes(pool)
        await pool.end()
    })

    describe("create", () => {
        it("should create an organization owned by the user", async () => {
            const organization = await organizationService.create(owner, { ...valid, name: " Toko Maju ", email: "", phone: "+62 21 1234567" })

            expect(organization).toMatchObject({
                name: "Toko Maju", user_id: owner, email: null, phone: "+62 21 1234567",
                fiscal_month_start: "1", fiscal_year_start: "2026", fiscal_month_end: "12", fiscal_year_end: "2026",
            })
        })
        it("should store a fiscal period that ends in the next year", async () => {
            const organization = await organizationService.create(outsider, { ...valid, fiscal_month_start: 4, fiscal_month_end: 3, fiscal_year_end: 2027 })

            expect(organization).toMatchObject({ fiscal_month_end: "3", fiscal_year_end: "2027" })
        })
        it("should not let the input choose the owner", async () => {
            const organization = await organizationService.create(outsider, { ...valid, user_id: owner })

            expect(organization.user_id).toBe(outsider)
        })
        it("should reject missing fields", async () => {
            const error = await organizationService.create(owner, {}).catch(e => e)

            expect(error).toBeInstanceOf(ValidationError)
            expect(Object.keys(error.errors).sort()).toEqual(["country_id", "currency_id", "fiscal_month_end", "fiscal_month_start", "fiscal_year_end", "fiscal_year_start", "name", "sector_id", "timezone_id"])
            await expect(organizationService.create(owner, null)).rejects.toBeInstanceOf(ValidationError)
        })
        it.each([
            ["fiscal_month_start", 13], ["fiscal_month_start", ""], ["fiscal_year_start", "abc"], ["fiscal_year_start", ""],
            ["fiscal_month_end", 13], ["fiscal_month_end", ""], ["fiscal_year_end", "abc"], ["fiscal_year_end", ""], ["fiscal_year_end", 2025],
            ["email", "bukan-email"], ["phone", "telepon"], ["sector_id", null], ["name", "a".repeat(101)],
        ])("should reject an invalid %s: %j", async (field, value) => {
            const error = await organizationService.create(owner, { ...valid, [field]: value }).catch(e => e)

            expect(Object.keys(error.errors)).toEqual([field])
        })
        it("should reject a fiscal period that ends before it starts in the same year", async () => {
            const error = await organizationService.create(owner, { ...valid, fiscal_month_start: 4, fiscal_month_end: 3 }).catch(e => e)

            expect(Object.keys(error.errors)).toEqual(["fiscal_month_end"])
        })
        it("should reject references that do not exist", async () => {
            const error = await organizationService.create(owner, { ...valid, sector_id: 99, country_id: 99, currency_id: 99, timezone_id: 99 }).catch(e => e)

            expect(Object.keys(error.errors).sort()).toEqual(["country_id", "currency_id", "sector_id", "timezone_id"])
        })
    })

    describe("access", () => {
        let id: number
        beforeAll(async () => {
            id = (await organizationService.create(owner, { ...valid, name: "Bersama" })).id
            // The owner is also stored as a member
            await db.insert(usersOrganizations).values([{ user_id: member, organization_id: id }, { user_id: owner, organization_id: id }])
        })

        it("should list owned and joined organizations apart, without duplicates", async () => {
            const ofOwner = await organizationService.getByUserId(owner)
            const ofMember = await organizationService.getByUserId(member)

            expect(names(ofOwner.owned)).toEqual(["Bersama", "Toko Maju"])
            expect(ofOwner.joined).toEqual([])
            expect(ofMember.owned).toEqual([])
            expect(names(ofMember.joined)).toEqual(["Bersama"])
        })
        it("should be accessible to the owner and members only", async () => {
            await expect(organizationService.findAccessible(owner, id)).resolves.toMatchObject({ id })
            await expect(organizationService.findAccessible(member, id)).resolves.toMatchObject({ id })
            await expect(organizationService.findAccessible(outsider, id)).rejects.toBeInstanceOf(NotFoundError)
            await expect(organizationService.findAccessible(owner, 99999)).rejects.toBeInstanceOf(NotFoundError)
        })
        it("should refuse storing the same member twice", async () => {
            await expect(db.insert(usersOrganizations).values({ user_id: member, organization_id: id })).rejects.toThrow()
        })
        it("should hide a deleted organization from everyone", async () => {
            await db.update(organizations).set({ deleted_at: new Date() }).where(eq(organizations.id, id))

            expect(names((await organizationService.getByUserId(owner)).owned)).toEqual(["Toko Maju"])
            expect((await organizationService.getByUserId(member)).joined).toEqual([])
            await expect(organizationService.findAccessible(owner, id)).rejects.toBeInstanceOf(NotFoundError)
            await expect(organizationService.findAccessible(member, id)).rejects.toBeInstanceOf(NotFoundError)
        })
    })

    describe("update and remove", () => {
        let id: number
        beforeAll(async () => {
            id = (await organizationService.create(owner, { ...valid, name: "Lama" })).id
            await db.insert(usersOrganizations).values({ user_id: member, organization_id: id })
        })

        it("should update the organization and its fiscal end", async () => {
            const updated = await organizationService.update(owner, id, { ...valid, name: "Baru", fiscal_month_start: 7, fiscal_month_end: 6, fiscal_year_end: 2027, user_id: outsider })

            expect(updated).toMatchObject({ id, name: "Baru", user_id: owner, fiscal_month_end: "6", fiscal_year_end: "2027" })
        })
        it("should reject invalid data and unknown references", async () => {
            const invalid = await organizationService.update(owner, id, { ...valid, name: "" }).catch(e => e)
            const unknown = await organizationService.update(owner, id, { ...valid, sector_id: 99 }).catch(e => e)

            expect(Object.keys(invalid.errors)).toEqual(["name"])
            expect(Object.keys(unknown.errors)).toEqual(["sector_id"])
        })
        it.each([["a member", member], ["an outsider", outsider]])("should refuse %s", async (_, userId) => {
            await expect(organizationService.update(userId, id, valid)).rejects.toBeInstanceOf(NotFoundError)
            await expect(organizationService.remove(userId, id)).rejects.toBeInstanceOf(NotFoundError)

            await expect(organizationService.findAccessible(owner, id)).resolves.toMatchObject({ name: "Baru" })
        })
        it("should soft delete the organization", async () => {
            await organizationService.remove(owner, id)

            const [row] = await db.select().from(organizations).where(eq(organizations.id, id))
            expect(row?.deleted_at).toBeInstanceOf(Date)
            expect(names((await organizationService.getByUserId(owner)).owned)).not.toContain("Baru")
            await expect(organizationService.findAccessible(member, id)).rejects.toBeInstanceOf(NotFoundError)
        })
        it("should throw not found when it is deleted or does not exist", async () => {
            for (const missing of [id, 99999]) {
                await expect(organizationService.update(owner, missing, valid)).rejects.toBeInstanceOf(NotFoundError)
                await expect(organizationService.remove(owner, missing)).rejects.toBeInstanceOf(NotFoundError)
            }
        })
    })

    it("should return the options of the form", async () => {
        const options = await organizationService.getOptions()

        expect(names(options.countries)).toEqual(["Indonesia"])
        expect(options.currencies[0]).toMatchObject({ code: "IDR" })
    })
})
