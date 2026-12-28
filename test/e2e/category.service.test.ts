import "dotenv/config"
import { drizzle } from "drizzle-orm/node-postgres";
import { eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import categoryService, { initialCategories } from "../../server/services/category.service"
import categoryRepo from "../../server/repositories/category.repository"
import { db } from "../../server/database";
import { category as categories, users } from "../../server/database/schema";
import { dropTablesAndTypes } from "../../server/utils/migration";
import { NotFoundError, ValidationError } from "../../server/utils/errors";


const pool = new Pool({
  host: process.env.PG_TEST_HOST,
  port: Number(process.env.PG_TEST_PORT),
  user: process.env.PG_TEST_USER,
  password: process.env.PG_TEST_PASSWORD,
  database: process.env.PG_TEST_DB,
})

describe("Category Service", () => {
    beforeAll(async () => {
        await migrate(drizzle({ client: pool }), { migrationsFolder: './server/database/migrations', migrationsTable: '__drizzle_migrations'})
        await db.insert(users).values([{ email: "test@example.com" }, { email: "other@example.com" }])
        await categoryRepo.createMany(1, initialCategories)
    })
    afterAll(async () => {
        await dropTablesAndTypes(pool)
        await pool.end()
    })

    describe("paginate", () => {
        it("should paginate categories ordered by name", async () => {
            const result = await categoryService.paginate(1, 1, 5)

            expect(result.total).toBe(7)
            expect(result.totalPages).toBe(2)
            expect(result.items.length).toBe(5)
            expect(result.items[0]?.name).toBe("Bahan Baku")
        })
        it("should return the remaining items on the last page", async () => {
            expect((await categoryService.paginate(1, 2, 5)).items.length).toBe(2)
            expect((await categoryService.paginate(1, 3, 5)).items).toEqual([])
        })
        it("should search by name, case insensitive", async () => {
            const result = await categoryService.paginate(1, 1, 15, { search: "barang" })

            expect(result.total).toBe(2)
            expect(result.items.map(item => item.name)).toEqual(["Barang Dagang", "Barang Jadi"])
        })
        it("should return empty result when search has no match", async () => {
            const result = await categoryService.paginate(1, 1, 15, { search: "tidak-ada" })

            expect(result.total).toBe(0)
            expect(result.items).toEqual([])
        })
        it("should not return categories of other organizations", async () => {
            expect((await categoryService.paginate(2, 1, 15)).total).toBe(0)
        })
        it("should throw error when page or perPage is less than 1", async () => {
            await expect(categoryService.paginate(1, 0, 5)).rejects.toThrow("page or perPage must be greater than 0")
            await expect(categoryService.paginate(1, 1, 0)).rejects.toThrow("page or perPage must be greater than 0")
        })
    })

    describe("create", () => {
        it("should create a category with a slug", async () => {
            const category = await categoryService.create(1, { name: " Alat Tulis & Café ", description: "Keperluan tulis" })

            expect(category.name).toBe("Alat Tulis & Café")
            expect(category.slug).toBe("alat-tulis-cafe")
            expect(category.organizationId).toBe(1)
        })
        it("should reject empty fields", async () => {
            const error = await categoryService.create(1, { name: "", description: "" }).catch(e => e)

            expect(error).toBeInstanceOf(ValidationError)
            expect(error.errors).toEqual({ name: "errors.category.name.required" })
        })
        it("should allow an empty or missing description, stored as null", async () => {
            const missing = await categoryService.create(1, { name: "Tanpa Deskripsi" })
            const blank = await categoryService.create(1, { name: "Deskripsi Kosong", description: "   " })

            expect(missing.description).toBeNull()
            expect(blank.description).toBeNull()
        })
        it("should reject missing and too long fields", async () => {
            await expect(categoryService.create(1, null)).rejects.toBeInstanceOf(ValidationError)

            const error = await categoryService.create(1, { name: "a".repeat(51), description: "a".repeat(256) }).catch(e => e)
            expect(Object.keys(error.errors).sort()).toEqual(["description", "name"])
        })
        it("should reject a name without letters or numbers", async () => {
            const error = await categoryService.create(1, { name: "&&&", description: "x" }).catch(e => e)

            expect(error.errors.name).toBe("errors.category.name.alphanumeric")
        })
        it("should use a custom slug, normalized", async () => {
            const category = await categoryService.create(1, { name: "Obat", slug: " Obat & Vitamin! ", description: "x" })

            expect(category.slug).toBe("obat-vitamin")
        })
        it("should derive the slug from the name when it is empty", async () => {
            const category = await categoryService.create(1, { name: "Pakan Ternak", slug: "", description: "x" })

            expect(category.slug).toBe("pakan-ternak")
        })
        it("should reject an invalid custom slug", async () => {
            const symbols = await categoryService.create(1, { name: "Sepatu", slug: "&&&", description: "x" }).catch(e => e)
            expect(symbols.errors).toEqual({ slug: "errors.category.slug.alphanumeric" })

            const long = await categoryService.create(1, { name: "Sepatu", slug: "a".repeat(51), description: "x" }).catch(e => e)
            expect(long.errors).toEqual({ slug: { key: "errors.category.slug.max", params: { max: 50 } } })
        })
        it("should reject a duplicate name, ignoring case, even with another slug", async () => {
            const error = await categoryService.create(1, { name: "barang dagang", slug: "lain", description: "x" }).catch(e => e)

            expect(error).toBeInstanceOf(ValidationError)
            expect(error.errors).toEqual({ name: "errors.category.name.used" })
        })
        it("should reject a duplicate slug", async () => {
            const error = await categoryService.create(1, { name: "Dagangan", slug: "barang-dagang", description: "x" }).catch(e => e)

            expect(error.errors).toEqual({ slug: "errors.category.slug.used" })
        })
        it("should not treat LIKE wildcards in the name as a duplicate", async () => {
            await expect(categoryService.create(1, { name: "J_sa", description: "x" })).resolves.toMatchObject({ slug: "j-sa" })
        })
        it("should allow the same name for another organization", async () => {
            const category = await categoryService.create(2, { name: "Jasa", description: "x" })

            expect(category.organizationId).toBe(2)
        })
    })

    describe("update", () => {
        it("should update a category and its slug", async () => {
            const created = await categoryService.create(1, { name: "Kemasan", description: "x" })
            const updated = await categoryService.update(1, created.id, { name: "Kemasan Produk", description: "y" })

            expect(updated).toMatchObject({ name: "Kemasan Produk", slug: "kemasan-produk", description: "y" })
            expect(updated.updatedAt.getTime()).not.toBe(created.updatedAt.getTime())
        })
        it("should clear the description", async () => {
            const created = await categoryService.create(1, { name: "Bersihkan", description: "x" })

            await expect(categoryService.update(1, created.id, { name: "Bersihkan", description: "" })).resolves.toMatchObject({ description: null })
        })
        it("should keep a custom slug", async () => {
            const created = await categoryService.create(1, { name: "Minuman", slug: "mnm", description: "x" })
            const updated = await categoryService.update(1, created.id, { name: "Minuman Dingin", slug: "mnm", description: "x" })

            expect(updated.slug).toBe("mnm")
        })
        it("should allow saving with its own name unchanged", async () => {
            const created = await categoryService.create(1, { name: "Suku Cadang", description: "x" })

            await expect(categoryService.update(1, created.id, { name: "Suku Cadang", description: "y" })).resolves.toMatchObject({ description: "y" })
        })
        it("should reject a name used by another category", async () => {
            const created = await categoryService.create(1, { name: "Elektronik", description: "x" })
            const error = await categoryService.update(1, created.id, { name: "Jasa", description: "x" }).catch(e => e)

            expect(error.errors.name).toBe("errors.category.name.used")
        })
        it("should reject invalid data", async () => {
            await expect(categoryService.update(1, 1, { name: "", description: "x" })).rejects.toBeInstanceOf(ValidationError)
        })
        it("should throw not found when the category does not exist", async () => {
            await expect(categoryService.update(1, 99999, { name: "X", description: "x" })).rejects.toBeInstanceOf(NotFoundError)
        })
        it("should not update a category owned by another organization", async () => {
            await expect(categoryService.update(2, 1, { name: "Hijack", description: "x" })).rejects.toBeInstanceOf(NotFoundError)

            expect((await categoryService.findByIdAndOrganizationId(1, 1))?.name).toBe("Barang Dagang")
        })
    })

    describe("remove", () => {
        it("should delete the category and free its name", async () => {
            const created = await categoryService.create(1, { name: "Hapus", description: "x" })

            await categoryService.remove(1, created.id)

            expect(await categoryService.findByIdAndOrganizationId(1, created.id)).toBeNull()
            await expect(categoryService.create(1, { name: "Hapus", description: "x" })).resolves.toBeDefined()
        })
        it("should keep the row and mark it as deleted", async () => {
            const created = await categoryService.create(1, { name: "Arsip", description: "x" })

            await categoryService.remove(1, created.id)

            const [row] = await db.select().from(categories).where(eq(categories.id, created.id))
            expect(row?.deletedAt).toBeInstanceOf(Date)
        })
        it("should hide a deleted category and reject changes to it", async () => {
            const created = await categoryService.create(1, { name: "Usang", description: "x" })
            const { total } = await categoryService.paginate(1, 1, 100)

            await categoryService.remove(1, created.id)

            expect((await categoryService.paginate(1, 1, 100)).total).toBe(total - 1)
            expect((await categoryService.paginate(1, 1, 100, { search: "Usang" })).items).toEqual([])
            await expect(categoryService.update(1, created.id, { name: "Usang" })).rejects.toBeInstanceOf(NotFoundError)
            await expect(categoryService.remove(1, created.id)).rejects.toBeInstanceOf(NotFoundError)
        })
        it("should throw not found when the category does not exist", async () => {
            await expect(categoryService.remove(1, 99999)).rejects.toBeInstanceOf(NotFoundError)
        })
        it("should not delete a category owned by another organization", async () => {
            await expect(categoryService.remove(2, 1)).rejects.toBeInstanceOf(NotFoundError)

            expect(await categoryService.findByIdAndOrganizationId(1, 1)).not.toBeNull()
        })
    })
})
