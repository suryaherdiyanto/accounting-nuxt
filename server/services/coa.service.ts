
import { ChartOfAccount } from "../database/schema";
import coaRepo from "../repositories/coa.repository";
import { ChartOfAccountInput, coaSchema, sortableColumns } from "../schemas/coa";
import { PaginatedResults } from "../types/paginate";
import { SortOrder } from "../types/sort";
import { NotFoundError, ValidationError } from "../utils/errors";

const parseInput = (input: unknown): ChartOfAccountInput => {
    const result = coaSchema.safeParse(input)

    if (!result.success) {
        throw ValidationError.fromZod(result.error)
    }

    return result.data
}

// Includes soft-deleted accounts, the DB unique constraint on (organization_id, code) still applies to them
const assertCodeAvailable = async (organizationId: number, code: string, ignoreId?: number) => {
    const existing = await coaRepo.findByCode(organizationId, code)

    if (existing && existing.id !== ignoreId) {
        throw new ValidationError({ code: "errors.coa.code.used" })
    }
}

export const initialChartOfAccounts: Pick<ChartOfAccount, "code" | "name" | "accountType">[] = [
    { code: "1000", name: "Kas", accountType: "Assets" },
    { code: "1010", name: "Bank", accountType: "Assets" },
    { code: "1020", name: "Piutang Usaha", accountType: "Assets" },
    { code: "1030", name: "Piutang Lain-lain", accountType: "Assets" },
    { code: "1040", name: "Persediaan Barang Dagang", accountType: "Assets" },
    { code: "1050", name: "Uang Muka Pembelian", accountType: "Assets" },
    { code: "1060", name: "Peralatan", accountType: "Assets" },
    { code: "1070", name: "Akumulasi Penyusutan Peralatan", accountType: "Assets" },
    { code: "2000", name: "Hutang Usaha", accountType: "Liabilities" },
    { code: "2010", name: "Hutang Pajak", accountType: "Liabilities" },
    { code: "2020", name: "Hutang Lain-lain", accountType: "Liabilities" },
    { code: "2030", name: "Pendapatan Diterima di Muka", accountType: "Liabilities" },
    { code: "2040", name: "PPN Penjualan", accountType: "Liabilities" },
    { code: "2050", name: "PPN Pembelian", accountType: "Liabilities" },
    { code: "3000", name: "Modal Pemilik", accountType: "Equity" },
    { code: "3010", name: "Prive", accountType: "Equity" },
    { code: "3020", name: "Laba Ditahan", accountType: "Equity" },
    { code: "4000", name: "Pendapatan Usaha", accountType: "Income" },
    { code: "4010", name: "Pendapatan Lain-lain", accountType: "Income" },
    { code: "5000", name: "Beban Pokok Penjualan (HPP)", accountType: "Expenses" },
    { code: "5010", name: "Beban Gaji & Upah", accountType: "Expenses" },
    { code: "5020", name: "Beban Sewa", accountType: "Expenses" },
    { code: "5030", name: "Beban Utilitas", accountType: "Expenses" },
    { code: "5040", name: "Beban Transportasi", accountType: "Expenses" },
    { code: "5050", name: "Beban Penyusutan", accountType: "Expenses" },
    { code: "5060", name: "Beban Pajak", accountType: "Expenses" },
    { code: "5070", name: "Beban Lain-lain", accountType: "Expenses" },
]

const findById = async (id: number) => {
    return await coaRepo.findById(id)
}

const findByName = async (organizationId: number, name: string) => {
    return await coaRepo.findByName(organizationId, name)
}

const getByOrganizationId = async (organizationId: number) => {
    return await coaRepo.getByOrganizationId(organizationId)
}

const countByOrganizationId = async (organizationId: number) => {
    return await coaRepo.countByOrganizationId(organizationId)
}

type PaginateOptions = {
    search?: string,
    sort?: { column: string, direction: SortOrder }
}

const paginate = async (organizationId: number, page: number, perPage: number, options: PaginateOptions = {}): Promise<PaginatedResults<ChartOfAccount>> => {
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

    const total = await coaRepo.countQuery(organizationId, query)
	const maxPage = Math.ceil(total / perPage)
    const chartOfAccounts = await coaRepo.query(organizationId, query)

    return {
        total: total,
		totalPages: maxPage,
		firstPage: 1,
		lastPage: maxPage,
        perPage: perPage,
        items: chartOfAccounts
    }
}

const findByIdAndOrganizationId = async (organizationId: number, id: number) => {
    return await coaRepo.findByIdAndOrganizationId(organizationId, id)
}

const create = async (organizationId: number, input: unknown): Promise<ChartOfAccount> => {
    const data = parseInput(input)
    await assertCodeAvailable(organizationId, data.code)

    const coa = await coaRepo.create(organizationId, data)
    if (!coa) throw new Error("Gagal menyimpan akun")

    return coa
}

const update = async (organizationId: number, id: number, input: unknown): Promise<ChartOfAccount> => {
    const data = parseInput(input)

    if (!await coaRepo.findByIdAndOrganizationId(organizationId, id)) throw new NotFoundError("errors.coa.notFound")
    await assertCodeAvailable(organizationId, data.code, id)

    const coa = await coaRepo.update(organizationId, id, data)
    if (!coa) throw new NotFoundError("errors.coa.notFound")

    return coa
}

const remove = async (organizationId: number, id: number): Promise<void> => {
    if (!await coaRepo.softDelete(organizationId, id)) throw new NotFoundError("errors.coa.notFound")
}

export default {
    initialChartOfAccounts,
    findById,
    findByName,
    getByOrganizationId,
    countByOrganizationId,
    paginate,
    findByIdAndOrganizationId,
    create,
    update,
    remove
}
