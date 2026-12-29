import "dotenv/config"
import { drizzle } from "drizzle-orm/node-postgres";
import { eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import vendorService from "../../server/services/vendor.service"
import { db } from "../../server/database";
import { vendors } from "../../server/database/schema";
import { dropTablesAndTypes } from "../../server/utils/migration";
import { NotFoundError, ValidationError } from "../../server/utils/errors";


const pool = new Pool({
  host: process.env.PG_TEST_HOST,
  port: Number(process.env.PG_TEST_PORT),
  user: process.env.PG_TEST_USER,
  password: process.env.PG_TEST_PASSWORD,
  database: process.env.PG_TEST_DB,
})

const names = (result: { items: { name: string }[] }) => result.items.map(item => item.name)

describe("Vendor Service", () => {
    beforeAll(async () => {
        await migrate(drizzle({ client: pool }), { migrationsFolder: './server/database/migrations', migrationsTable: '__drizzle_migrations'})
        await db.insert(vendors).values([
            { organizationId: 1, name: "Sumber Makmur", phone: "0211111111", email: "info@makmur.test", address: "Jl. Merdeka 1" },
            { organizationId: 1, name: "Cahaya Abadi", phone: "0222222222", email: "sales_1@abadi.test" },
            { organizationId: 1, name: "Berkah 100%", phone: "0233333333" },
            { organizationId: 1, name: "Anugerah", phone: "0244444444" },
            { organizationId: 1, name: "Anugerah", phone: "0255555555" },
            { organizationId: 3, name: "Vendor Lain", phone: "0211111111" },
        ])
    })
    afterAll(async () => {
        await dropTablesAndTypes(pool)
        await pool.end()
    })

    describe("paginate", () => {
        it("should paginate vendors ordered by name, then id", async () => {
            const result = await vendorService.paginate(1, 1, 3)

            expect(result).toMatchObject({ total: 5, totalPages: 2 })
            expect(result.items.map(item => item.phone)).toEqual(["0244444444", "0255555555", "0233333333"])
        })
        it("should return the remaining items on the last page", async () => {
            expect(names(await vendorService.paginate(1, 2, 3))).toEqual(["Cahaya Abadi", "Sumber Makmur"])
            expect((await vendorService.paginate(1, 3, 3)).items).toEqual([])
        })
        it.each([
            ["name, case insensitive", "sumber", ["Sumber Makmur"]],
            ["phone", "02222", ["Cahaya Abadi"]],
            ["email", "@MAKMUR", ["Sumber Makmur"]],
        ])("should search by %s", async (_field, search, expected) => {
            const result = await vendorService.paginate(1, 1, 15, { search })

            expect(result.total).toBe(expected.length)
            expect(names(result)).toEqual(expected)
        })
        it("should match LIKE wildcards literally", async () => {
            const search = async (search: string) => {
                const result = await vendorService.paginate(1, 1, 15, { search })
                expect(result.total).toBe(result.items.length)
                return names(result)
            }

            expect(await search("%")).toEqual(["Berkah 100%"])
            expect(await search("_")).toEqual(["Cahaya Abadi"])
            expect(await search("\\")).toEqual([])
        })
        it("should return empty result when search has no match", async () => {
            expect(await vendorService.paginate(1, 1, 15, { search: "tidak-ada" })).toMatchObject({ total: 0, items: [] })
        })
        it("should not return vendors of other organizations", async () => {
            expect((await vendorService.paginate(2, 1, 15)).total).toBe(0)
            expect(names(await vendorService.paginate(3, 1, 15, { search: "0211111111" }))).toEqual(["Vendor Lain"])
        })
        it("should throw error when page or perPage is less than 1", async () => {
            await expect(vendorService.paginate(1, 0, 5)).rejects.toThrow("page or perPage must be greater than 0")
            await expect(vendorService.paginate(1, 1, 0)).rejects.toThrow("page or perPage must be greater than 0")
        })
    })

    describe("findByIdAndOrganizationId", () => {
        it("should find a vendor of the organization only", async () => {
            const created = await vendorService.create(1, { name: "Cari", phone: "1" })

            expect((await vendorService.findByIdAndOrganizationId(1, created.id))?.name).toBe("Cari")
            expect(await vendorService.findByIdAndOrganizationId(2, created.id)).toBeNull()
            expect(await vendorService.findByIdAndOrganizationId(1, 99999)).toBeNull()
        })
    })

    describe("create", () => {
        it("should create a vendor, trimmed", async () => {
            const vendor = await vendorService.create(1, { name: " Maju Jaya ", phone: " 0812 ", email: " halo@maju.test ", address: " Jl. Sudirman\nJakarta " })

            expect(vendor).toMatchObject({ name: "Maju Jaya", phone: "0812", email: "halo@maju.test", address: "Jl. Sudirman\nJakarta", organizationId: 1 })
        })
        it("should store empty or missing optional fields as null", async () => {
            const missing = await vendorService.create(1, { name: "Tanpa Kontak", phone: "1" })
            const blank = await vendorService.create(1, { name: "Kontak Kosong", phone: "1", email: "  ", address: "" })

            expect(missing).toMatchObject({ email: null, address: null })
            expect(blank).toMatchObject({ email: null, address: null })
        })
        it("should reject missing required fields", async () => {
            const error = await vendorService.create(1, { name: " ", email: "", address: "" }).catch(e => e)

            expect(error).toBeInstanceOf(ValidationError)
            expect(error.errors).toEqual({ name: "errors.vendor.name.required", phone: "errors.vendor.phone.required" })
            await expect(vendorService.create(1, null)).rejects.toBeInstanceOf(ValidationError)
        })
        it("should reject too long fields", async () => {
            const error = await vendorService.create(1, { name: "a".repeat(256), phone: "1".repeat(31), email: `${"a".repeat(255)}@b.co` }).catch(e => e)

            expect(error.errors).toEqual({
                name: { key: "errors.vendor.name.max", params: { max: 255 } },
                phone: { key: "errors.vendor.phone.max", params: { max: 30 } },
                email: { key: "errors.vendor.email.max", params: { max: 255 } },
            })
        })
        it("should reject an invalid email", async () => {
            const error = await vendorService.create(1, { name: "X", phone: "1", email: "bukan-email" }).catch(e => e)

            expect(error.errors).toEqual({ email: "errors.vendor.email.invalid" })
        })
        it("should allow vendors with the same data", async () => {
            const data = { name: "Kembar", phone: "1", email: "kembar@example.test" }
            const first = await vendorService.create(1, data)

            expect((await vendorService.create(1, data)).id).not.toBe(first.id)
        })
        it("should ignore an organization or id in the input", async () => {
            const vendor = await vendorService.create(1, { id: 12345, organizationId: 2, name: "Aman", phone: "1" })

            expect(vendor.organizationId).toBe(1)
            expect(vendor.id).not.toBe(12345)
        })
    })

    describe("update", () => {
        it("should update a vendor", async () => {
            const created = await vendorService.create(1, { name: "Lama", phone: "1" })
            const updated = await vendorService.update(1, created.id, { name: "Baru", phone: "2", email: "baru@example.test", address: "Bandung" })

            expect(updated).toMatchObject({ id: created.id, name: "Baru", phone: "2", email: "baru@example.test", address: "Bandung" })
            expect(updated.updated_at!.getTime()).not.toBe(created.updated_at!.getTime())
        })
        it("should clear the optional fields", async () => {
            const created = await vendorService.create(1, { name: "Bersihkan", phone: "1", email: "a@example.test", address: "x" })

            await expect(vendorService.update(1, created.id, { name: "Bersihkan", phone: "1", email: "", address: "" })).resolves.toMatchObject({ email: null, address: null })
        })
        it("should reject invalid data", async () => {
            const created = await vendorService.create(1, { name: "Tetap", phone: "1" })

            await expect(vendorService.update(1, created.id, { name: "", phone: "1" })).rejects.toBeInstanceOf(ValidationError)
            expect((await vendorService.findByIdAndOrganizationId(1, created.id))?.name).toBe("Tetap")
        })
        it("should throw not found when the vendor does not exist", async () => {
            await expect(vendorService.update(1, 99999, { name: "X", phone: "1" })).rejects.toBeInstanceOf(NotFoundError)
        })
        it("should not update a vendor of another organization", async () => {
            const created = await vendorService.create(1, { name: "Milik Satu", phone: "1" })

            await expect(vendorService.update(2, created.id, { name: "Hijack", phone: "1" })).rejects.toBeInstanceOf(NotFoundError)
            expect((await vendorService.findByIdAndOrganizationId(1, created.id))?.name).toBe("Milik Satu")
        })
    })

    describe("remove", () => {
        it("should keep the row and mark it as deleted", async () => {
            const created = await vendorService.create(1, { name: "Arsip", phone: "1" })

            await vendorService.remove(1, created.id)

            const [row] = await db.select().from(vendors).where(eq(vendors.id, created.id))
            expect(row?.deleted_at).toBeInstanceOf(Date)
        })
        it("should hide a deleted vendor and reject changes to it", async () => {
            const created = await vendorService.create(1, { name: "Usang", phone: "1" })
            const { total } = await vendorService.paginate(1, 1, 100)

            await vendorService.remove(1, created.id)

            expect(await vendorService.findByIdAndOrganizationId(1, created.id)).toBeNull()
            expect((await vendorService.paginate(1, 1, 100)).total).toBe(total - 1)
            expect(await vendorService.paginate(1, 1, 100, { search: "Usang" })).toMatchObject({ total: 0, items: [] })
            await expect(vendorService.update(1, created.id, { name: "Usang", phone: "1" })).rejects.toBeInstanceOf(NotFoundError)
            await expect(vendorService.remove(1, created.id)).rejects.toBeInstanceOf(NotFoundError)
        })
        it("should throw not found when the vendor does not exist", async () => {
            await expect(vendorService.remove(1, 99999)).rejects.toBeInstanceOf(NotFoundError)
        })
        it("should not delete a vendor of another organization", async () => {
            const created = await vendorService.create(1, { name: "Bukan Milikmu", phone: "1" })

            await expect(vendorService.remove(2, created.id)).rejects.toBeInstanceOf(NotFoundError)
            expect(await vendorService.findByIdAndOrganizationId(1, created.id)).not.toBeNull()
        })
    })
})
