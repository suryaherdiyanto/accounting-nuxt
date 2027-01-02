import "dotenv/config"
import { drizzle } from "drizzle-orm/node-postgres";
import { eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import productService from "../../server/services/product.service"
import categoryService from "../../server/services/category.service"
import fileManagerRepo from "../../server/repositories/filemanager.repository"
import { db } from "../../server/database";
import { products, users } from "../../server/database/schema";
import { dropTablesAndTypes } from "../../server/utils/migration";
import { NotFoundError, ValidationError } from "../../server/utils/errors";
import { decodeId, encodeId } from "../../server/utils/hashid";
import { SortOrder } from "../../server/types/sort";
import { readProductBody } from "../../server/utils/product";
import { toProductResponse } from "../../server/utils/responses/product";


const pool = new Pool({
  host: process.env.PG_TEST_HOST,
  port: Number(process.env.PG_TEST_PORT),
  user: process.env.PG_TEST_USER,
  password: process.env.PG_TEST_PASSWORD,
  database: process.env.PG_TEST_DB,
})

// A valid body, the tests change what they are about
const input = (data: Record<string, unknown> = {}) => ({ name: "Produk",productType: "physical", costPrice: 10000, sellingPrice: 15000, ...data })
const errorsOf = async (promise: Promise<unknown>) => {
    const error = await promise.catch(e => e)
    expect(error).toBeInstanceOf(ValidationError)
    return error.errors
}
const createFile = async (organizationId: number, filename: string, extension: string) =>
    (await fileManagerRepo.create(organizationId, { filename, extension, size: 1, path: `${organizationId}/${filename}`, storage: "local" }))!

describe("Product Service", () => {
    beforeAll(async () => {
        await migrate(drizzle({ client: pool }), { migrationsFolder: './server/database/migrations', migrationsTable: '__drizzle_migrations'})
        await db.insert(users).values([{ email: "test@example.com" }, { email: "other@example.com" }])
        for (const name of ["Teh", "Kopi", "Gula"]) await productService.create(1, input({ name }))
        await productService.create(1, input({ name: "Kopi" }))
        await productService.create(1, input({ name: "Diskon_50%" }))
    })
    afterAll(async () => {
        await dropTablesAndTypes(pool)
        await pool.end()
    })

    describe("paginate", () => {
        it("should paginate products ordered by name, then id", async () => {
            const result = await productService.paginate(1, 1, 4)

            expect(result).toMatchObject({ total: 5, totalPages: 2 })
            expect(result.items.map(item => item.name)).toEqual(["Diskon_50%", "Gula", "Kopi", "Kopi"])
        })
        it("should return the remaining items on the last page", async () => {
            expect((await productService.paginate(1, 2, 4)).items.map(item => item.name)).toEqual(["Teh"])
        })
        it("should search the name, ignoring case", async () => {
            const names = async (search: string) => (await productService.paginate(1, 1, 15, { search })).items.map(item => item.name)

            expect(await names("gul")).toEqual(["Gula"])
            expect(await names("DISKON")).toEqual(["Diskon_50%"])
            expect(await names("kopi")).toEqual(["Kopi", "Kopi"])
            expect(await names("tidak ada")).toEqual([])
        })
        it("should order by the selling price, then name", async () => {
            const names = async (direction: SortOrder) => (await productService.paginate(3, 1, 15, { sort: { column: "sellingPrice", direction } })).items.map(item => item.name)
            for (const [name, sellingPrice] of [["B", 200], ["C", 100], ["A", 200]] as const) await productService.create(3, input({ name, sellingPrice }))

            expect(await names(SortOrder.ASC)).toEqual(["C", "A", "B"])
            expect(await names(SortOrder.DESC)).toEqual(["A", "B", "C"])
        })
        it("should throw error when ordering by a column that is not sortable", async () => {
            await expect(productService.paginate(1, 1, 15, { sort: { column: "name", direction: SortOrder.ASC } })).rejects.toThrow("Kolom name tidak dapat diurutkan")
        })
        it("should not treat LIKE wildcards in the search as wildcards", async () => {
            expect((await productService.paginate(1, 1, 15, { search: "%" })).total).toBe(1)
            expect((await productService.paginate(1, 1, 15, { search: "_" })).total).toBe(1)
        })
        it("should not return products of another organization", async () => {
            expect(await productService.paginate(2, 1, 15)).toMatchObject({ total: 0, items: [] })
        })
        it("should throw error when page or perPage is less than 1", async () => {
            await expect(productService.paginate(1, 0, 5)).rejects.toThrow("page or perPage must be greater than 0")
            await expect(productService.paginate(1, 1, 0)).rejects.toThrow("page or perPage must be greater than 0")
        })
    })

    describe("create", () => {
        it("should create a product", async () => {
            const product = await productService.create(1, input({ name: " Lampu ", productType: "physical", includeTax: true, description: "Terang" }))

            expect(product).toMatchObject({
                name: "Lampu", productType: "physical", costPrice: 10000, sellingPrice: 15000,
                includeTax: true, description: "Terang", filemanagerId: null, file: null, organizationId: 1,
            })
        })
        it("should store empty optional fields as null", async () => {
            const missing = await productService.create(1, input())
            const blank = await productService.create(1, input({ description: " ", file_id: null }))

            for (const product of [missing, blank]) {
                expect(product).toMatchObject({ description: null, filemanagerId: null, includeTax: false })
            }
        })
        it("should compute the iso prices, without floating point errors", async () => {
            const product = await productService.create(1, input({ costPrice: 19.99, sellingPrice: 1.15 }))

            expect(product).toMatchObject({ costPrice: 19.99, costPriceIso: 1999, sellingPrice: 1.15, sellingPriceIso: 115 })
        })
        it("should accept the smallest and the largest price", async () => {
            const product = await productService.create(1, input({ costPrice: 0, sellingPrice: 9999999999.99 }))

            expect(product).toMatchObject({ costPrice: 0, costPriceIso: 0, sellingPrice: 9999999999.99, sellingPriceIso: 999999999999 })
        })
        it("should ignore iso prices and ids sent by the client", async () => {
            const product = await productService.create(1, input({ costPriceIso: 1, sellingPriceIso: 1, organizationId: 2, id: 9999 }))

            expect(product).toMatchObject({ costPriceIso: 1000000, sellingPriceIso: 1500000, organizationId: 1 })
            expect(product.id).not.toBe(9999)
        })
        it.each(["digital", "service"])("should not need nor keep the cost price of a %s product", async (productType) => {
            for (const costPrice of [undefined, null, 10000, -1]) {
                const product = await productService.create(1, input({ productType, costPrice }))

                expect(product).toMatchObject({ productType, costPrice: null, costPriceIso: null })
            }
            // Left out entirely
            await expect(productService.create(1, { name: "Jasa", productType, sellingPrice: 1 })).resolves.toMatchObject({ costPrice: null })
        })
        it("should reject missing fields", async () => {
            await expect(productService.create(1, null)).rejects.toBeInstanceOf(ValidationError)

            expect(await errorsOf(productService.create(1, { name: "",productType: "", costPrice: null }))).toEqual({
                name: "errors.product.name.required",
               productType: "errors.product.product_type.required",
                costPrice: "errors.product.cost_price.required",
                sellingPrice: "errors.product.selling_price.required",
            })
        })
        it("should reject too long fields and an unknown type", async () => {
            expect(await errorsOf(productService.create(1, input({ name: "a".repeat(256), productType: "lain" })))).toEqual({
                name: { key: "errors.product.name.max", params: { max: 255 } },
               productType: "errors.product.product_type.invalid",
            })
        })
        it.each([
            [-1, "min"],
            [19.999, "decimals"],
            [10000000000, "max"],
            ["10000", "invalid"],
        ])("should reject the price %s", async (price, reason) => {
            const errors = await errorsOf(productService.create(1, input({ costPrice: price, sellingPrice: price })))

            // `max` comes with its limit
            expect(errors.costPrice.key ?? errors.costPrice).toBe(`errors.product.cost_price.${reason}`)
            expect(errors.sellingPrice.key ?? errors.sellingPrice).toBe(`errors.product.selling_price.${reason}`)
        })
    })

    describe("categories", () => {
        const createCategory = (organizationId: number, name: string) => categoryService.create(organizationId, { name })
        const namesOf = (product: { categories: { name: string }[] } | null) => product?.categories.map(category => category.name)
        let food: number, drink: number, foreign: number

        beforeAll(async () => {
            food = (await createCategory(1, "Makanan")).id
            drink = (await createCategory(1, "Minuman")).id
            foreign = (await createCategory(2, "Rahasia")).id
        })

        it("should save them once each, and return them ordered by name", async () => {
            const product = await productService.create(1, input({ name: "Paket", category_ids: [drink, food, drink] }))

            expect(namesOf(product)).toEqual(["Makanan", "Minuman"])
            expect(namesOf(await productService.findByIdAndOrganizationId(1, product.id))).toEqual(["Makanan", "Minuman"])
            expect(namesOf((await productService.paginate(1, 1, 15, { search: "Paket" })).items[0]!)).toEqual(["Makanan", "Minuman"])
        })
        it("should replace and remove them", async () => {
            const { id } = await productService.create(1, input({ category_ids: [food] }))

            expect(namesOf(await productService.update(1, id, input({ category_ids: [drink] })))).toEqual(["Minuman"])
            expect(namesOf(await productService.findByIdAndOrganizationId(1, id))).toEqual(["Minuman"])
            await productService.update(1, id, input())
            expect(namesOf(await productService.findByIdAndOrganizationId(1, id))).toEqual([])
        })
        it("should reject one of another organization, deleted or unknown, and keep the current ones", async () => {
            const deleted = (await createCategory(1, "Lama")).id
            await categoryService.remove(1, deleted)
            const { id } = await productService.create(1, input({ category_ids: [food] }))

            for (const category_id of [foreign, deleted, 99999, 0]) {
                expect(await errorsOf(productService.create(1, input({ category_ids: [food, category_id] })))).toEqual({ category_ids: "errors.product.category_ids.notFound" })
                await expect(productService.update(1, id, input({ category_ids: [category_id] }))).rejects.toBeInstanceOf(ValidationError)
            }
            expect(namesOf(await productService.findByIdAndOrganizationId(1, id))).toEqual(["Makanan"])
        })
        it("should reject anything that is not a list", async () => {
            expect(await errorsOf(productService.create(1, input({ category_ids: "abc" })))).toEqual({ category_ids: "errors.product.category_ids.invalid" })
        })
        it("should filter on a category, together with the search", async () => {
            const snack = (await createCategory(1, "Camilan")).id
            await productService.create(1, input({ name: "Keripik", category_ids: [snack, food] }))
            await productService.create(1, input({ name: "Biskuit", category_ids: [snack] }))

            const first = await productService.paginate(1, 1, 1, { categoryIds: [snack] })
            expect(first).toMatchObject({ total: 2, totalPages: 2 })
            expect(first.items.map(item => item.name)).toEqual(["Biskuit"])
            // Every category of the product, not only the filtered one
            const result = await productService.paginate(1, 1, 15, { categoryIds: [snack], search: "kerip" })
            expect(result.total).toBe(1)
            expect(namesOf(result.items[0]!)).toEqual(["Camilan", "Makanan"])
        })
        it("should return products in any of the categories, each once", async () => {
            const [hot, cold] = [(await createCategory(1, "Panas")).id, (await createCategory(1, "Dingin")).id]
            await productService.create(1, input({ name: "Termos", category_ids: [hot, cold] }))
            await productService.create(1, input({ name: "Kompor", category_ids: [hot] }))
            await productService.create(1, input({ name: "Es Batu", category_ids: [cold] }))

            const result = await productService.paginate(1, 1, 15, { categoryIds: [hot, cold] })
            expect(result.total).toBe(3)
            expect(result.items.map(item => item.name)).toEqual(["Es Batu", "Kompor", "Termos"])
            // An unknown one doesn't take away the others
            expect((await productService.paginate(1, 1, 15, { categoryIds: [hot, 0] })).total).toBe(2)
        })
        it("should filter on a product type, together with a category", async () => {
            const mixed = (await createCategory(1, "Campuran")).id
            await productService.create(1, input({ name: "Ebook", productType: "digital", category_ids: [mixed] }))
            await productService.create(1, input({ name: "Buku", category_ids: [mixed] }))

            const result = await productService.paginate(1, 1, 15, { categoryIds: [mixed], productType: "digital" })
            expect(result.total).toBe(1)
            expect(result.items.map(item => item.name)).toEqual(["Ebook"])

            const digital = await productService.paginate(1, 1, 100, { productType: "digital" })
            expect(digital.total).toBe(digital.items.length)
            expect(digital.items.every(item => item.productType === "digital")).toBe(true)
        })
        it("should return nothing for a category that is unknown, deleted or of another organization", async () => {
            const deleted = (await createCategory(1, "Lama")).id
            await productService.create(1, input({ category_ids: [deleted] }))
            await categoryService.remove(1, deleted)

            for (const categoryId of [0, 99999, deleted, foreign]) {
                expect(await productService.paginate(1, 1, 15, { categoryIds: [categoryId] })).toMatchObject({ total: 0, items: [] })
            }
        })
        it("should no longer return a category once it is deleted", async () => {
            const category = (await createCategory(1, "Musiman")).id
            const { id } = await productService.create(1, input({ category_ids: [food, category] }))

            await categoryService.remove(1, category)

            expect(namesOf(await productService.findByIdAndOrganizationId(1, id))).toEqual(["Makanan"])
        })
        it("should decode the ids of the request, and obfuscate them in the response", async () => {
            vi.stubGlobal("readBody", async () => input({ category_ids: [encodeId(food), "bukan-id"] }))
            const body = await readProductBody({} as Parameters<typeof readProductBody>[0])
            vi.unstubAllGlobals()

            expect(body.category_ids).toEqual([food, 0])
            const response = toProductResponse(await productService.create(1, input({ category_ids: [food] })))
            expect(response.categories).toEqual([{ id: encodeId(food), name: "Makanan" }])
        })
    })

    describe("image", () => {
        it("should save an image of the organization, and return it with the product", async () => {
            const file = await createFile(1, "foto.png", "png")
            const { id } = await productService.create(1, input({ file_id: file.id }))

            expect((await productService.findByIdAndOrganizationId(1, id))?.file).toMatchObject({ id: file.id, filename: "foto.png" })
        })
        it("should replace and remove the image", async () => {
            const [first, second] = [await createFile(1, "a.png", "png"), await createFile(1, "b.jpg", "jpg")]
            const { id } = await productService.create(1, input({ file_id: first.id }))

            expect((await productService.update(1, id, input({ file_id: second.id }))).file?.filename).toBe("b.jpg")
            expect(await productService.update(1, id, input({ file_id: null }))).toMatchObject({ filemanagerId: null, file: null })
        })
        it("should reject a file of another organization, or one that does not exist", async () => {
            const file = await createFile(2, "rahasia.png", "png")
            const { id } = await productService.create(1, input())

            for (const file_id of [file.id, 99999, 0]) {
                expect(await errorsOf(productService.create(1, input({ file_id })))).toEqual({ file_id: "errors.product.file_id.notFound" })
            }
            expect(await errorsOf(productService.update(1, id, input({ file_id: file.id })))).toEqual({ file_id: "errors.product.file_id.notFound" })
            expect((await productService.findByIdAndOrganizationId(1, id))?.file).toBeNull()
        })
        it("should reject a file that is not an image", async () => {
            const file = await createFile(1, "nota.pdf", "pdf")

            expect(await errorsOf(productService.create(1, input({ file_id: file.id })))).toEqual({ file_id: "errors.product.file_id.notImage" })
        })
    })

    describe("update", () => {
        it("should update a product and recompute its iso prices", async () => {
            const created = await productService.create(1, input({ name: "Meja" }))
            const updated = await productService.update(1, created.id, input({ name: "Meja Kayu", costPrice: 0.29, sellingPrice: 20000 }))

            expect(updated).toMatchObject({ name: "Meja Kayu", productType: "physical", costPrice: 0.29, costPriceIso: 29, sellingPrice: 20000, sellingPriceIso: 2000000 })
            expect(updated.updatedAt!.getTime()).not.toBe(created.updatedAt!.getTime())
        })
        it("should drop the cost price when it becomes a service, and require it to become physical again", async () => {
            const { id } = await productService.create(1, input())

            expect(await productService.update(1, id, input({ productType: "service" }))).toMatchObject({ costPrice: null, costPriceIso: null })
            expect(await errorsOf(productService.update(1, id, input({ costPrice: null })))).toEqual({ costPrice: "errors.product.cost_price.required" })
        })
        it("should reject invalid data", async () => {
            await expect(productService.update(1, 1, input({ name: "" }))).rejects.toBeInstanceOf(ValidationError)
        })
        it("should throw not found when the product does not exist", async () => {
            await expect(productService.update(1, 99999, input())).rejects.toBeInstanceOf(NotFoundError)
        })
        it("should not update a product owned by another organization", async () => {
            await expect(productService.update(2, 1, input({ name: "Hijack" }))).rejects.toBeInstanceOf(NotFoundError)

            expect((await productService.findByIdAndOrganizationId(1, 1))?.name).toBe("Teh")
        })
    })

    describe("remove", () => {
        it("should keep the row, and mark it as deleted", async () => {
            const { id } = await productService.create(1, input())

            await productService.remove(1, id)

            const [row] = await db.select().from(products).where(eq(products.id, id))
            expect(row?.deletedAt).toBeInstanceOf(Date)
        })
        it("should hide a deleted product and reject changes to it", async () => {
            const { id } = await productService.create(1, input({ name: "Usang" }))

            await productService.remove(1, id)

            expect(await productService.findByIdAndOrganizationId(1, id)).toBeNull()
            expect((await productService.paginate(1, 1, 100, { search: "Usang" })).items).toEqual([])
            await expect(productService.update(1, id, input())).rejects.toBeInstanceOf(NotFoundError)
            await expect(productService.remove(1, id)).rejects.toBeInstanceOf(NotFoundError)
        })
        it("should throw not found when the product does not exist", async () => {
            await expect(productService.remove(1, 99999)).rejects.toBeInstanceOf(NotFoundError)
        })
        it("should not delete a product owned by another organization", async () => {
            await expect(productService.remove(2, 1)).rejects.toBeInstanceOf(NotFoundError)

            expect(await productService.findByIdAndOrganizationId(1, 1)).not.toBeNull()
        })
    })

    describe("response", () => {
        it("should have obfuscated ids and no internal columns", async () => {
            const file = await createFile(1, "foto.webp", "webp")
            const product = await productService.create(1, input({ file_id: file.id }))
            const response = toProductResponse(product)

            expect(Object.keys(response).sort()).toEqual(["categories", "costPrice", "createdAt", "description", "file", "id", "includeTax", "name", "productType", "sellingPrice", "updatedAt"])
            expect(decodeId(response.id)).toBe(product.id)
            expect(Object.keys(response.file!)).toEqual(["id", "filename"])
            expect(decodeId(response.file!.id)).toBe(file.id)
        })
    })
})
