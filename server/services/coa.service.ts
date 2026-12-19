
import { z } from "zod";
import { ChartOfAccount } from "../database/schema";
import coaRepo, { ChartOfAccountSortable } from "../repositories/coa.repository";
import { PaginatedResults } from "../types/paginate";
import { SortOrder } from "../types/sort";
import { NotFoundError, ValidationError } from "../utils/errors";

export const accountTypes = ["Assets", "Liabilities", "Equity", "Income", "Expenses"] as const
// Columns the list may be ordered by, must match `ChartOfAccountSortable` in the repository
export const sortableColumns = ["created_at", "updated_at", "balance"] as const satisfies readonly (keyof ChartOfAccountSortable)[]

const coaSchema = z.object({
    code: z.string({ error: "Kode akun wajib diisi" }).trim().min(1, "Kode akun wajib diisi").max(20, "Kode akun maksimal 20 karakter"),
    name: z.string({ error: "Nama akun wajib diisi" }).trim().min(1, "Nama akun wajib diisi").max(100, "Nama akun maksimal 100 karakter"),
    account_type: z.enum(accountTypes, { error: (issue) => issue.input === undefined || issue.input === "" ? "Tipe akun wajib dipilih" : "Tipe akun tidak valid" }),
})

export type ChartOfAccountInput = z.infer<typeof coaSchema>

const parseInput = (input: unknown): ChartOfAccountInput => {
    const result = coaSchema.safeParse(input)

    if (!result.success) {
        const errors: Record<string, string> = {}
        for (const issue of result.error.issues) {
            const field = String(issue.path[0] ?? "form")
            // keep the first message per field
            errors[field] ??= issue.message
        }
        throw new ValidationError(errors)
    }

    return result.data
}

// Includes soft-deleted accounts, the DB unique constraint on (user_id, code) still applies to them
const assertCodeAvailable = async (userId: number, code: string, ignoreId?: number) => {
    const existing = await coaRepo.findByCode(userId, code)

    if (existing && existing.id !== ignoreId) {
        throw new ValidationError({ code: "Kode akun sudah digunakan" })
    }
}

export const initialChartOfAccounts: Pick<ChartOfAccount, "code" | "name" | "account_type">[] = [
    { code: "1000", name: "Kas", account_type: "Assets" },
    { code: "1010", name: "Bank", account_type: "Assets" },
    { code: "1020", name: "Piutang Usaha", account_type: "Assets" },
    { code: "1030", name: "Piutang Lain-lain", account_type: "Assets" },
    { code: "1040", name: "Persediaan Barang Dagang", account_type: "Assets" },
    { code: "1050", name: "Uang Muka Pembelian", account_type: "Assets" },
    { code: "1060", name: "Peralatan", account_type: "Assets" },
    { code: "1070", name: "Akumulasi Penyusutan Peralatan", account_type: "Assets" },
    { code: "2000", name: "Hutang Usaha", account_type: "Liabilities" },
    { code: "2010", name: "Hutang Pajak", account_type: "Liabilities" },
    { code: "2020", name: "Hutang Lain-lain", account_type: "Liabilities" },
    { code: "2030", name: "Pendapatan Diterima di Muka", account_type: "Liabilities" },
    { code: "2040", name: "PPN Penjualan", account_type: "Liabilities" },
    { code: "2050", name: "PPN Pembelian", account_type: "Liabilities" },
    { code: "3000", name: "Modal Pemilik", account_type: "Equity" },
    { code: "3010", name: "Prive", account_type: "Equity" },
    { code: "3020", name: "Laba Ditahan", account_type: "Equity" },
    { code: "4000", name: "Pendapatan Usaha", account_type: "Income" },
    { code: "4010", name: "Pendapatan Lain-lain", account_type: "Income" },
    { code: "5000", name: "Beban Pokok Penjualan (HPP)", account_type: "Expenses" },
    { code: "5010", name: "Beban Gaji & Upah", account_type: "Expenses" },
    { code: "5020", name: "Beban Sewa", account_type: "Expenses" },
    { code: "5030", name: "Beban Utilitas", account_type: "Expenses" },
    { code: "5040", name: "Beban Transportasi", account_type: "Expenses" },
    { code: "5050", name: "Beban Penyusutan", account_type: "Expenses" },
    { code: "5060", name: "Beban Pajak", account_type: "Expenses" },
    { code: "5070", name: "Beban Lain-lain", account_type: "Expenses" },
]

const findById = async (id: number) => {
    return await coaRepo.findById(id)
}

const findByName = async (userId: number, name: string) => {
    return await coaRepo.findByName(userId, name)
}

const getByUserId = async (userId: number) => {
    return await coaRepo.getByUserId(userId)
}

const countByUserId = async (userId: number) => {
    return await coaRepo.countByUserId(userId)
}

type PaginateOptions = {
    search?: string,
    sort?: { column: string, direction: SortOrder }
}

const paginate = async (userId: number, page: number, perPage: number, options: PaginateOptions = {}): Promise<PaginatedResults<ChartOfAccount>> => {
	if (page < 1 || perPage < 1) {
		throw new Error("page or perPage must be greater than 0")
	}

    const offset = (page - 1) * perPage
    const { sort } = options

    if (sort && !(sortableColumns as readonly string[]).includes(sort.column)) {
        throw new Error(`Kolom ${sort.column} tidak dapat diurutkan`)
    }

    const query = {
		limit: perPage,
		offset,
        search: options.search ? { name: options.search } : undefined,
        sort: sort ? { [sort.column]: sort.direction } : undefined,
	}

    const total = await coaRepo.countQuery(userId, query)
	const maxPage = Math.ceil(total / perPage)
    const chartOfAccounts = await coaRepo.query(userId, query)

    return {
        total: total,
		totalPages: maxPage,
		firstPage: 1,
		lastPage: maxPage,
        perPage: perPage,
        items: chartOfAccounts
    }
}

const findByIdAndUserId = async (userId: number, id: number) => {
    return await coaRepo.findByIdAndUserId(userId, id)
}

const create = async (userId: number, input: unknown): Promise<ChartOfAccount> => {
    const data = parseInput(input)
    await assertCodeAvailable(userId, data.code)

    const coa = await coaRepo.create(userId, data)
    if (!coa) throw new Error("Gagal menyimpan akun")

    return coa
}

const update = async (userId: number, id: number, input: unknown): Promise<ChartOfAccount> => {
    const data = parseInput(input)

    if (!await coaRepo.findByIdAndUserId(userId, id)) throw new NotFoundError("Akun tidak ditemukan")
    await assertCodeAvailable(userId, data.code, id)

    const coa = await coaRepo.update(userId, id, data)
    if (!coa) throw new NotFoundError("Akun tidak ditemukan")

    return coa
}

const remove = async (userId: number, id: number): Promise<void> => {
    if (!await coaRepo.softDelete(userId, id)) throw new NotFoundError("Akun tidak ditemukan")
}

export default {
    initialChartOfAccounts,
    findById,
    findByName,
    getByUserId,
    countByUserId,
    paginate,
    findByIdAndUserId,
    create,
    update,
    remove
}
