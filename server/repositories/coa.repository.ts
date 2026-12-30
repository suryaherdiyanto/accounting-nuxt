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
	accountType?: ChartOfAccountType,
}

export type ChartOfAccountSearchable = {
	name?: string,
}

export type ChartOfAccountSortable = {
	createdAt?: SortOrder,
	updatedAt?: SortOrder,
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
            organizationId: organizationId,
            deletedAt: { isNull: true }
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
            organizationId: organizationId,
            name: name
        }
    })

    return coa || null
}

const getByOrganizationId = async (organizationId: number, limit?: number, offset?: number): Promise<ChartOfAccount[]> => {
    return await db.query.chartOfAccounts.findMany({
        where: {
            organizationId: organizationId,
            deletedAt: { isNull: true }
        },
        limit: limit,
        offset: offset,
        orderBy: {
            createdAt: "desc"
        }
    })
}

const findByCode = async (organizationId: number, code: string): Promise<ChartOfAccount | null> => {
    const coa = await db.query.chartOfAccounts.findFirst({
        where: {
            organizationId: organizationId,
            code: code
        }
    })

    return coa || null
}

const query = async (organizationId: number, query: ChartOfAccountQuery): Promise<ChartOfAccount[]> => {
	const orderClauses = Object.entries(query.sort || {}).map(([column, order]) => ({
		column: chartOfAccounts[column as keyof ChartOfAccountSortable],
		order: order
	}))
	const orders = buildOrder(orderClauses)
	const conditions = query.filter ? Object.entries(query.filter).map(([column, value]) => eq(chartOfAccounts[column as keyof ChartOfAccount], value)) : []

	return await db.select().from(chartOfAccounts).where(
						and(
							eq(chartOfAccounts.organizationId, organizationId),
							isNull(chartOfAccounts.deletedAt),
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
						eq(chartOfAccounts.organizationId, organizationId),
						isNull(chartOfAccounts.deletedAt),
						...conditions,
						ilike (
							chartOfAccounts.name, `%${query.search?.name || ''}%`
						)
					)
			)
}

const countByOrganizationId = async (organizationId: number): Promise<number> => {
    return await db.$count(chartOfAccounts, and(eq(chartOfAccounts.organizationId, organizationId), isNull(chartOfAccounts.deletedAt)))
}

// organizationId comes from the `organizationId` argument, so callers don't pass it in the data
const create = async (organizationId: number, data: Omit<NewChartOfAccount, "organizationId">): Promise<ChartOfAccount | null> => {
    const result = await db.insert(chartOfAccounts).values({
        organizationId: organizationId,
        name: data.name,
        code: data.code,
        accountType: data.accountType,
        balance: data.balance ?? 0
    }).returning();

    return result[0] || null;
}

type UpdateChartOfAccount = Partial<Pick<NewChartOfAccount, "name" | "code" | "accountType">>

const update = async (organizationId: number, id: number, data: UpdateChartOfAccount): Promise<ChartOfAccount | null> => {
    const result = await db.update(chartOfAccounts)
        .set({ ...data, updatedAt: new Date() })
        .where(and(
            eq(chartOfAccounts.id, id),
            eq(chartOfAccounts.organizationId, organizationId),
            isNull(chartOfAccounts.deletedAt)
        ))
        .returning()

    return result[0] || null
}

// Soft delete, the row stays for the audit trail
const softDelete = async (organizationId: number, id: number): Promise<boolean> => {
    const result = await db.update(chartOfAccounts)
        .set({ deletedAt: new Date() })
        .where(and(
            eq(chartOfAccounts.id, id),
            eq(chartOfAccounts.organizationId, organizationId),
            isNull(chartOfAccounts.deletedAt)
        ))
        .returning({ id: chartOfAccounts.id })

    return result.length > 0
}

const createMany = async (organizationId: number, data: Omit<NewChartOfAccount, "organizationId">[]) => {
    await db.insert(chartOfAccounts).values(
        data.map(item => ({
            organizationId: organizationId,
            name: item.name,
            code: item.code,
            accountType: item.accountType,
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
