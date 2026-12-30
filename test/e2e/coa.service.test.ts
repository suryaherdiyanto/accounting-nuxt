import "dotenv/config"
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Pool } from "pg";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import coaService, { initialChartOfAccounts } from "../../server/services/coa.service"
import { db } from "../../server/database";
import { chartOfAccounts, users } from "../../server/database/schema";
import { dropTablesAndTypes } from "../../server/utils/migration";
import { NotFoundError, ValidationError } from "../../server/utils/errors";
import { SortOrder } from "../../server/types/sort";


const pool = new Pool({
  host: process.env.PG_TEST_HOST,
  port: Number(process.env.PG_TEST_PORT),
  user: process.env.PG_TEST_USER,
  password: process.env.PG_TEST_PASSWORD,
  database: process.env.PG_TEST_DB,
})
const initialAccounts = initialChartOfAccounts.map(account => ({ ...account, organizationId: 1 }))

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

	describe("paginate", () => {
		it("should paginate chart of accounts", async () => {
			const result = await coaService.paginate(1, 1, 5)

			expect(result).not.toBeNull()
			expect(result.items.length).toBe(5)
			expect(result.total).toBe(27)
			expect(result.totalPages).toBe(6)
		})
		it("should return empty items if page exceeds total pages", async () => {
			const result = await coaService.paginate(1, 7, 5)
			expect(result.items.length).toBe(0)
		})
		it("should return correct items for the last page", async () => {
			const result = await coaService.paginate(1, 6, 5)
			expect(result.items.length).toBe(2)
		})
		it("should throw error, when page or perpage less than 1", async () => {
			await expect(coaService.paginate(1, 0 ,5)).rejects.toThrow("page or perPage must be greater than 0")

			await expect(coaService.paginate(1, -1, 5)).rejects.toThrow("page or perPage must be greater than 0")

			await expect(coaService.paginate(1, 1, 0)).rejects.toThrow("page or perPage must be greater than 0")

			await expect(coaService.paginate(1, 1, -5)).rejects.toThrow("page or perPage must be greater than 0")
		})
	})

	describe("paginate with search and sort", () => {
		it("should search accounts by name, case insensitive", async () => {
			const result = await coaService.paginate(1, 1, 15, { search: "beban" })

			expect(result.total).toBe(8)
			expect(result.items.every(item => item.name.toLowerCase().includes("beban"))).toBe(true)
		})
		it("should return empty result when search has no match", async () => {
			const result = await coaService.paginate(1, 1, 15, { search: "tidak-ada" })

			expect(result.total).toBe(0)
			expect(result.items).toEqual([])
		})
		it("should not return accounts of other organizations", async () => {
			const result = await coaService.paginate(2, 1, 15)

			expect(result.total).toBe(0)
		})
		it("should order by a sortable column", async () => {
			await db.update(chartOfAccounts).set({ balance: 500 }).where(eq(chartOfAccounts.code, "1010"))

			const desc = await coaService.paginate(1, 1, 5, { sort: { column: "balance", direction: SortOrder.DESC } })
			expect(desc.items[0]?.code).toBe("1010")

			const asc = await coaService.paginate(1, 1, 27, { sort: { column: "balance", direction: SortOrder.ASC } })
			expect(asc.items.at(-1)?.code).toBe("1010")
		})
		it("should order by a column whose name differs from its attribute", async () => {
			await db.update(chartOfAccounts).set({ createdAt: new Date("2000-01-01") }).where(eq(chartOfAccounts.code, "1020"))

			const asc = await coaService.paginate(1, 1, 5, { sort: { column: "createdAt", direction: SortOrder.ASC } })
			expect(asc.items[0]?.code).toBe("1020")

			const desc = await coaService.paginate(1, 1, 27, { sort: { column: "createdAt", direction: SortOrder.DESC } })
			expect(desc.items.at(-1)?.code).toBe("1020")
		})
		it("should reject ordering by a column that is not sortable", async () => {
			await expect(coaService.paginate(1, 1, 5, { sort: { column: "name", direction: SortOrder.ASC } })).rejects.toThrow("tidak dapat diurutkan")
		})
	})

	describe("create", () => {
		it("should create a chart of account", async () => {
			const coa = await coaService.create(1, { code: " 6000 ", name: "Beban Marketing", accountType: "Expenses" })

			expect(coa.id).toBeDefined()
			expect(coa.code).toBe("6000")
			expect(coa.organizationId).toBe(1)
			expect(coa.balance).toBe(0)
		})
		it("should reject empty or invalid fields", async () => {
			const error = await coaService.create(1, { code: "", name: "", accountType: "Foo" }).catch(e => e)

			expect(error).toBeInstanceOf(ValidationError)
			expect(Object.keys(error.errors).sort()).toEqual(["accountType", "code", "name"])
			expect(error.errors.code).toBe("errors.coa.code.required")
			expect(error.errors.accountType).toBe("errors.coa.accountType.invalid")
		})
		it("should ask to choose the account type when it is empty", async () => {
			const error = await coaService.create(1, { code: "6100", name: "Test", accountType: "" }).catch(e => e)

			expect(error.errors.accountType).toBe("errors.coa.accountType.required")
		})
		it("should reject missing fields", async () => {
			await expect(coaService.create(1, {})).rejects.toBeInstanceOf(ValidationError)
			await expect(coaService.create(1, null)).rejects.toBeInstanceOf(ValidationError)
		})
		it("should reject duplicate code for the same organization", async () => {
			const error = await coaService.create(1, { code: "1000", name: "Kas Kecil", accountType: "Assets" }).catch(e => e)

			expect(error).toBeInstanceOf(ValidationError)
			expect(error.errors.code).toBe("errors.coa.code.used")
		})
		it("should allow the same code for another organization", async () => {
			await db.insert(users).values({ email: "other@example.com" })
			const coa = await coaService.create(2, { code: "1000", name: "Kas", accountType: "Assets" })

			expect(coa.organizationId).toBe(2)
		})
	})

	describe("update", () => {
		it("should update a chart of account", async () => {
			const created = await coaService.create(1, { code: "6010", name: "Beban Iklan", accountType: "Expenses" })
			const updated = await coaService.update(1, created.id, { code: "6011", name: "Beban Iklan Digital", accountType: "Expenses" })

			expect(updated.code).toBe("6011")
			expect(updated.name).toBe("Beban Iklan Digital")
			expect(updated.updatedAt.getTime()).toBeGreaterThanOrEqual(created.updatedAt.getTime())
		})
		it("should allow saving with its own code unchanged", async () => {
			const coa = await coaService.create(1, { code: "6020", name: "Beban Servis", accountType: "Expenses" })
			const updated = await coaService.update(1, coa.id, { code: "6020", name: "Beban Servis Mobil", accountType: "Expenses" })

			expect(updated.name).toBe("Beban Servis Mobil")
		})
		it("should reject a code used by another account", async () => {
			const coa = await coaService.create(1, { code: "6030", name: "Beban Test", accountType: "Expenses" })
			const error = await coaService.update(1, coa.id, { code: "1000", name: "Beban Test", accountType: "Expenses" }).catch(e => e)

			expect(error).toBeInstanceOf(ValidationError)
			expect(error.errors.code).toBe("errors.coa.code.used")
		})
		it("should reject invalid data", async () => {
			await expect(coaService.update(1, 1, { code: "1000", name: "", accountType: "Assets" })).rejects.toBeInstanceOf(ValidationError)
		})
		it("should throw not found when the account does not exist", async () => {
			await expect(coaService.update(1, 99999, { code: "7000", name: "X", accountType: "Assets" })).rejects.toBeInstanceOf(NotFoundError)
		})
		it("should not update an account owned by another organization", async () => {
			await expect(coaService.update(2, 1, { code: "7001", name: "Hijack", accountType: "Assets" })).rejects.toBeInstanceOf(NotFoundError)

			expect((await coaService.findByIdAndOrganizationId(1, 1))?.name).toBe("Kas")
		})
	})

	describe("remove", () => {
		it("should soft delete and hide the account from reads", async () => {
			const coa = await coaService.create(1, { code: "6040", name: "Beban Hapus", accountType: "Expenses" })
			const before = (await coaService.paginate(1, 1, 5)).total

			await coaService.remove(1, coa.id)

			expect(await coaService.findByIdAndOrganizationId(1, coa.id)).toBeNull()
			expect((await coaService.paginate(1, 1, 5)).total).toBe(before - 1)
			expect((await coaService.paginate(1, 1, 5, { search: "Beban Hapus" })).total).toBe(0)
		})
		it("should throw not found when deleting twice", async () => {
			const coa = await coaService.create(1, { code: "6050", name: "Beban Dua Kali", accountType: "Expenses" })
			await coaService.remove(1, coa.id)

			await expect(coaService.remove(1, coa.id)).rejects.toBeInstanceOf(NotFoundError)
		})
		it("should throw not found when the account does not exist", async () => {
			await expect(coaService.remove(1, 99999)).rejects.toBeInstanceOf(NotFoundError)
		})
		it("should not delete an account owned by another organization", async () => {
			await expect(coaService.remove(2, 1)).rejects.toBeInstanceOf(NotFoundError)

			expect(await coaService.findByIdAndOrganizationId(1, 1)).not.toBeNull()
		})
	})
})
