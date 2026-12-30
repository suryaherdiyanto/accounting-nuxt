import "dotenv/config"
import { drizzle } from "drizzle-orm/node-postgres";
import { eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import customerService from "../../server/services/customer.service"
import { db } from "../../server/database";
import { customers } from "../../server/database/schema";
import { dropTablesAndTypes } from "../../server/utils/migration";
import { NotFoundError, ValidationError } from "../../server/utils/errors";


const pool = new Pool({
  host: process.env.PG_TEST_HOST,
  port: Number(process.env.PG_TEST_PORT),
  user: process.env.PG_TEST_USER,
  password: process.env.PG_TEST_PASSWORD,
  database: process.env.PG_TEST_DB,
})

const names = (items: { name: string }[]) => items.map(item => item.name)

describe("Customer Service", () => {
    beforeAll(async () => {
        await migrate(drizzle({ client: pool }), { migrationsFolder: './server/database/migrations', migrationsTable: '__drizzle_migrations'})
        // Not in the order of the name
        await db.insert(customers).values([
            { name: "Dewi Lestari", phone: "0812-1111", email: "dewi@toko.test", organizationId: 1 },
            { name: "Andi Wijaya", phone: "0812-2222", email: "andi@kantor.test", organizationId: 1 },
            { name: "Citra 100%", phone: "0857-3333", organizationId: 1 },
            { name: "Budi Santoso", phone: "0857-4444", email: "budi_s@toko.test", organizationId: 1 },
            { name: "Budi Santoso", phone: "0857-5555", organizationId: 1 },
        ])
    })
    afterAll(async () => {
        await dropTablesAndTypes(pool)
        await pool.end()
    })

    describe("paginate", () => {
        it("should paginate customers ordered by name, then id", async () => {
            const result = await customerService.paginate(1, 1, 3)

            expect(result).toMatchObject({ total: 5, totalPages: 2, perPage: 3 })
            expect(result.items.map(item => item.phone)).toEqual(["0812-2222", "0857-4444", "0857-5555"])
        })
        it("should return the remaining items on the last page", async () => {
            expect(names((await customerService.paginate(1, 2, 3)).items)).toEqual(["Citra 100%", "Dewi Lestari"])
            expect((await customerService.paginate(1, 3, 3)).items).toEqual([])
        })
        it("should search by name, phone or email, case insensitive", async () => {
            const search = async (keyword: string) => {
                const { total, items } = await customerService.paginate(1, 1, 15, { search: keyword })
                expect(total).toBe(items.length)
                return names(items)
            }

            expect(await search("LESTARI")).toEqual(["Dewi Lestari"])
            expect(await search("0812")).toEqual(["Andi Wijaya", "Dewi Lestari"])
            expect(await search("Toko.test")).toEqual(["Budi Santoso", "Dewi Lestari"])
        })
        it("should match the wildcards of LIKE literally", async () => {
            const search = async (keyword: string) => names((await customerService.paginate(1, 1, 15, { search: keyword })).items)

            expect(await search("%")).toEqual(["Citra 100%"])
            expect(await search("_")).toEqual(["Budi Santoso"])
            expect(await search("\\")).toEqual([])
        })
        it("should return empty result when search has no match", async () => {
            const result = await customerService.paginate(1, 1, 15, { search: "tidak-ada" })

            expect(result).toMatchObject({ total: 0, totalPages: 0, items: [] })
        })
        it("should not return customers of other organizations", async () => {
            expect((await customerService.paginate(2, 1, 15)).total).toBe(0)
            expect((await customerService.paginate(2, 1, 15, { search: "0812" })).items).toEqual([])
        })
        it("should throw error when page or perPage is less than 1", async () => {
            await expect(customerService.paginate(1, 0, 5)).rejects.toThrow("page or perPage must be greater than 0")
            await expect(customerService.paginate(1, 1, 0)).rejects.toThrow("page or perPage must be greater than 0")
        })
    })

    describe("create", () => {
        it("should create a customer, trimmed", async () => {
            const customer = await customerService.create(1, { name: " PT Maju ", phone: " +62 21 1234567 ", email: " info@maju.test ", address: " Jl. Merdeka 1\nJakarta " })

            expect(customer).toMatchObject({
                name: "PT Maju", phone: "+62 21 1234567", email: "info@maju.test", address: "Jl. Merdeka 1\nJakarta",
                organizationId: 1, deleted_at: null
            })
        })
        it("should store empty or missing optional fields as null", async () => {
            const missing = await customerService.create(1, { name: "Tanpa Email", phone: "1" })
            const blank = await customerService.create(1, { name: "Email Kosong", phone: "2", email: "", address: "   " })

            expect(missing).toMatchObject({ email: null, address: null })
            expect(blank).toMatchObject({ email: null, address: null })
        })
        it("should reject empty and missing required fields", async () => {
            const required = { name: "errors.customer.name.required", phone: "errors.customer.phone.required" }
            const blank = await customerService.create(1, { name: " ", phone: "" }).catch(e => e)

            expect(blank).toBeInstanceOf(ValidationError)
            expect(blank.errors).toEqual(required)
            expect((await customerService.create(1, {}).catch(e => e)).errors).toEqual(required)
            await expect(customerService.create(1, null)).rejects.toBeInstanceOf(ValidationError)
        })
        it("should reject too long fields", async () => {
            const error = await customerService.create(1, { name: "a".repeat(256), phone: "1".repeat(31), email: `${"a".repeat(250)}@b.test` }).catch(e => e)

            expect(error.errors).toEqual({
                name: { key: "errors.customer.name.max", params: { max: 255 } },
                phone: { key: "errors.customer.phone.max", params: { max: 30 } },
                email: { key: "errors.customer.email.max", params: { max: 255 } },
            })
        })
        it("should reject an invalid email", async () => {
            const error = await customerService.create(1, { name: "X", phone: "1", email: "bukan-email" }).catch(e => e)

            expect(error.errors).toEqual({ email: "errors.customer.email.format" })
        })
        it("should allow customers with the same data", async () => {
            const data = { name: "Kembar", phone: "0800", email: "kembar@toko.test" }
            const first = await customerService.create(1, data)
            const second = await customerService.create(1, data)

            expect(second.id).not.toBe(first.id)
        })
        it("should ignore an organization in the input", async () => {
            const customer = await customerService.create(1, { name: "Organisasi", phone: "1", organizationId: 2 })

            expect(customer.organizationId).toBe(1)
        })
    })

    describe("update", () => {
        it("should update a customer", async () => {
            const created = await customerService.create(1, { name: "Lama", phone: "1" })
            const updated = await customerService.update(1, created.id, { name: "Baru", phone: "2", email: "baru@toko.test", address: "Bandung" })

            expect(updated).toMatchObject({ id: created.id, name: "Baru", phone: "2", email: "baru@toko.test", address: "Bandung" })
            expect(updated.created_at).toEqual(created.created_at)
            expect(updated.updated_at!.getTime()).not.toBe(created.updated_at!.getTime())
        })
        it("should clear the optional fields", async () => {
            const created = await customerService.create(1, { name: "Bersihkan", phone: "1", email: "a@b.test", address: "x" })

            await expect(customerService.update(1, created.id, { name: "Bersihkan", phone: "1", email: "", address: "" })).resolves.toMatchObject({ email: null, address: null })
        })
        it("should reject invalid data", async () => {
            const error = await customerService.update(1, 1, { name: "", phone: "1", email: "x" }).catch(e => e)

            expect(error).toBeInstanceOf(ValidationError)
            expect(Object.keys(error.errors).sort()).toEqual(["email", "name"])
        })
        it("should throw not found when the customer does not exist", async () => {
            await expect(customerService.update(1, 99999, { name: "X", phone: "1" })).rejects.toBeInstanceOf(NotFoundError)
        })
        it("should not update a customer of another organization", async () => {
            await expect(customerService.update(2, 1, { name: "Hijack", phone: "1" })).rejects.toBeInstanceOf(NotFoundError)

            expect((await customerService.findByIdAndOrganizationId(1, 1))?.name).toBe("Dewi Lestari")
        })
    })

    describe("findByIdAndOrganizationId", () => {
        it("should only find a customer within its organization", async () => {
            expect(await customerService.findByIdAndOrganizationId(1, 1)).toMatchObject({ name: "Dewi Lestari" })
            expect(await customerService.findByIdAndOrganizationId(2, 1)).toBeNull()
            expect(await customerService.findByIdAndOrganizationId(1, 99999)).toBeNull()
        })
    })

    describe("remove", () => {
        it("should keep the row and mark it as deleted", async () => {
            const created = await customerService.create(1, { name: "Arsip", phone: "1" })

            await customerService.remove(1, created.id)

            const [row] = await db.select().from(customers).where(eq(customers.id, created.id))
            expect(row?.deleted_at).toBeInstanceOf(Date)
        })
        it("should hide a deleted customer and reject changes to it", async () => {
            const created = await customerService.create(1, { name: "Usang", phone: "1" })
            const { total } = await customerService.paginate(1, 1, 100)

            await customerService.remove(1, created.id)

            expect(await customerService.findByIdAndOrganizationId(1, created.id)).toBeNull()
            expect((await customerService.paginate(1, 1, 100)).total).toBe(total - 1)
            expect((await customerService.paginate(1, 1, 100, { search: "Usang" })).items).toEqual([])
            await expect(customerService.update(1, created.id, { name: "Usang", phone: "1" })).rejects.toBeInstanceOf(NotFoundError)
            await expect(customerService.remove(1, created.id)).rejects.toBeInstanceOf(NotFoundError)
        })
        it("should throw not found when the customer does not exist", async () => {
            await expect(customerService.remove(1, 99999)).rejects.toBeInstanceOf(NotFoundError)
        })
        it("should not delete a customer of another organization", async () => {
            await expect(customerService.remove(2, 1)).rejects.toBeInstanceOf(NotFoundError)

            expect(await customerService.findByIdAndOrganizationId(1, 1)).not.toBeNull()
        })
    })
})
