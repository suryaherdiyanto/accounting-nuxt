import { ChartOfAccount, chartOfAccounts, NewChartOfAccount } from "../database/schema";
import { db } from "../database";
import { and, asc, eq, ilike, isNull } from "drizzle-orm";
import { buildOrder } from "../utils/order";
import { SortOrder } from "../types/sort";

export enum ChartOfAccountType {
	Assets = "Assets",
	Liabilities = "Liabilities",
	Equity = "Equity",
	Income = "Income",
	Expenses = "Expenses"
}

export type ChartOfAccountFilterable = {
	code?: string,
	account_type?: ChartOfAccountType,
}

export type ChartOfAccountSearchable = {
	name?: string,
}

export type ChartOfAccountSortable = {
	created_at?: SortOrder,
	updated_at?: SortOrder,
	balance?: SortOrder
}

export type ChartOfAccountQuery = {
	filter?: ChartOfAccountFilterable,
	search?: ChartOfAccountSearchable,
	sort?: ChartOfAccountSortable,
	limit: number,
	offset: number
}

const findById = async (id: number): Promise<ChartOfAccount | null> => {
    const coa = await db.query.chartOfAccounts.findFirst({
        where: {
            id: id
        }
    })

    return coa || null
}

// Scoped to the organization and ignores soft-deleted rows
const findByIdAndOrganizationId = async (organizationId: number, id: number): Promise<ChartOfAccount | null> => {
    const coa = await db.query.chartOfAccounts.findFirst({
        where: {
            id: id,
            organization_id: organizationId,
            deleted_at: { isNull: true }
        }
    })

    return coa || null
}

const countAll = async (): Promise<number> => {
	return await db.$count(chartOfAccounts)
}

const findByName = async (organizationId: number, name: string): Promise<ChartOfAccount | null> => {
    const coa = await db.query.chartOfAccounts.findFirst({
        where: {
            organization_id: organizationId,
            name: name
        }
    })

    return coa || null
}

const getByOrganizationId = async (organizationId: number, limit?: number, offset?: number): Promise<ChartOfAccount[]> => {
    return await db.query.chartOfAccounts.findMany({
        where: {
            organization_id: organizationId,
            deleted_at: { isNull: true }
        },
        limit: limit,
        offset: offset,
        orderBy: {
            created_at: "desc"
        }
    })
}

const findByCode = async (organizationId: number, code: string): Promise<ChartOfAccount | null> => {
    const coa = await db.query.chartOfAccounts.findFirst({
        where: {
            organization_id: organizationId,
            code: code
        }
    })

    return coa || null
}

const query = async (organizationId: number, query: ChartOfAccountQuery): Promise<ChartOfAccount[]> => {
	const orderClauses = Object.entries(query.sort || {}).map(([column, order]) => ({
		column,
		order: order
	}))
	const orders = buildOrder(orderClauses)
	const conditions = query.filter ? Object.entries(query.filter).map(([column, value]) => eq(chartOfAccounts[column as keyof ChartOfAccount], value)) : []

	return await db.select().from(chartOfAccounts).where(
						and(
							eq(chartOfAccounts.organization_id, organizationId),
							isNull(chartOfAccounts.deleted_at),
							...conditions,
							ilike (
								chartOfAccounts.name, `%${query.search?.name || ''}%`
							)
						)
					)
					.limit(query.limit)
					.offset(query.offset)
					// id as tie-breaker keeps pagination stable
					.orderBy(...orders, asc(chartOfAccounts.id))
}

const countQuery = async (organizationId: number, query: ChartOfAccountQuery): Promise<number> => {
	const conditions = query.filter ? Object.entries(query.filter).map(([column, value]) => eq(chartOfAccounts[column as keyof ChartOfAccount], value)) : []

	return await db.$count(chartOfAccounts, 
					and(
						eq(chartOfAccounts.organization_id, organizationId),
						isNull(chartOfAccounts.deleted_at),
						...conditions,
						ilike (
							chartOfAccounts.name, `%${query.search?.name || ''}%`
						)
					)
			)
}

const countByOrganizationId = async (organizationId: number): Promise<number> => {
    return await db.$count(chartOfAccounts, and(eq(chartOfAccounts.organization_id, organizationId), isNull(chartOfAccounts.deleted_at)))
}

// organization_id comes from the `organizationId` argument, so callers don't pass it in the data
const create = async (organizationId: number, data: Omit<NewChartOfAccount, "organization_id">): Promise<ChartOfAccount | null> => {
    const result = await db.insert(chartOfAccounts).values({
        organization_id: organizationId,
        name: data.name,
        code: data.code,
        account_type: data.account_type,
        balance: data.balance ?? 0
    }).returning();

    return result[0] || null;
}

type UpdateChartOfAccount = Partial<Pick<NewChartOfAccount, "name" | "code" | "account_type">>

const update = async (organizationId: number, id: number, data: UpdateChartOfAccount): Promise<ChartOfAccount | null> => {
    const result = await db.update(chartOfAccounts)
        .set({ ...data, updated_at: new Date() })
        .where(and(
            eq(chartOfAccounts.id, id),
            eq(chartOfAccounts.organization_id, organizationId),
            isNull(chartOfAccounts.deleted_at)
        ))
        .returning()

    return result[0] || null
}

// Soft delete, the row stays for the audit trail
const softDelete = async (organizationId: number, id: number): Promise<boolean> => {
    const result = await db.update(chartOfAccounts)
        .set({ deleted_at: new Date() })
        .where(and(
            eq(chartOfAccounts.id, id),
            eq(chartOfAccounts.organization_id, organizationId),
            isNull(chartOfAccounts.deleted_at)
        ))
        .returning({ id: chartOfAccounts.id })

    return result.length > 0
}

const createMany = async (organizationId: number, data: Omit<NewChartOfAccount, "organization_id">[]) => {
    await db.insert(chartOfAccounts).values(
        data.map(item => ({
            organization_id: organizationId,
            name: item.name,
            code: item.code,
            account_type: item.account_type,
            balance: item.balance ?? 0
        }))
    );
}

export default {
    findById,
    findByIdAndOrganizationId,
    update,
    softDelete,
    findByName,
    getByOrganizationId,
    countByOrganizationId,
    findByCode,
    create,
    createMany,
	query,
	countQuery,
	countAll
}
