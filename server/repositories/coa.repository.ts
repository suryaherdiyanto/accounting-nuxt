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

// Scoped to the owner and ignores soft-deleted rows
const findByIdAndUserId = async (userId: number, id: number): Promise<ChartOfAccount | null> => {
    const coa = await db.query.chartOfAccounts.findFirst({
        where: {
            id: id,
            user_id: userId,
            deleted_at: { isNull: true }
        }
    })

    return coa || null
}

const countAll = async (): Promise<number> => {
	return await db.$count(chartOfAccounts)
}

const findByName = async (userId: number, name: string): Promise<ChartOfAccount | null> => {
    const coa = await db.query.chartOfAccounts.findFirst({
        where: {
            user_id: userId,
            name: name
        }
    })

    return coa || null
}

const getByUserId = async (userId: number, limit?: number, offset?: number): Promise<ChartOfAccount[]> => {
    return await db.query.chartOfAccounts.findMany({
        where: {
            user_id: userId,
            deleted_at: { isNull: true }
        },
        limit: limit,
        offset: offset,
        orderBy: {
            created_at: "desc"
        }
    })
}

const findByCode = async (userId: number, code: string): Promise<ChartOfAccount | null> => {
    const coa = await db.query.chartOfAccounts.findFirst({
        where: {
            user_id: userId,
            code: code
        }
    })

    return coa || null
}

const query = async (userId: number, query: ChartOfAccountQuery): Promise<ChartOfAccount[]> => {
	const orderClauses = Object.entries(query.sort || {}).map(([column, order]) => ({
		column,
		order: order
	}))
	const orders = buildOrder(orderClauses)
	const conditions = query.filter ? Object.entries(query.filter).map(([column, value]) => eq(chartOfAccounts[column as keyof ChartOfAccount], value)) : []

	return await db.select().from(chartOfAccounts).where(
						and(
							eq(chartOfAccounts.user_id, userId),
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

const countQuery = async (userId: number, query: ChartOfAccountQuery): Promise<number> => {
	const conditions = query.filter ? Object.entries(query.filter).map(([column, value]) => eq(chartOfAccounts[column as keyof ChartOfAccount], value)) : []

	return await db.$count(chartOfAccounts, 
					and(
						eq(chartOfAccounts.user_id, userId),
						isNull(chartOfAccounts.deleted_at),
						...conditions,
						ilike (
							chartOfAccounts.name, `%${query.search?.name || ''}%`
						)
					)
			)
}

const countByUserId = async (userId: number): Promise<number> => {
    return await db.$count(chartOfAccounts, and(eq(chartOfAccounts.user_id, userId), isNull(chartOfAccounts.deleted_at)))
}

// user_id comes from the `userId` argument, so callers don't pass it in the data
const create = async (userId: number, data: Omit<NewChartOfAccount, "user_id">): Promise<ChartOfAccount | null> => {
    const result = await db.insert(chartOfAccounts).values({
        user_id: userId,
        name: data.name,
        code: data.code,
        account_type: data.account_type,
        balance: data.balance ?? 0
    }).returning();

    return result[0] || null;
}

type UpdateChartOfAccount = Partial<Pick<NewChartOfAccount, "name" | "code" | "account_type">>

const update = async (userId: number, id: number, data: UpdateChartOfAccount): Promise<ChartOfAccount | null> => {
    const result = await db.update(chartOfAccounts)
        .set({ ...data, updated_at: new Date() })
        .where(and(
            eq(chartOfAccounts.id, id),
            eq(chartOfAccounts.user_id, userId),
            isNull(chartOfAccounts.deleted_at)
        ))
        .returning()

    return result[0] || null
}

// Soft delete, the row stays for the audit trail
const softDelete = async (userId: number, id: number): Promise<boolean> => {
    const result = await db.update(chartOfAccounts)
        .set({ deleted_at: new Date() })
        .where(and(
            eq(chartOfAccounts.id, id),
            eq(chartOfAccounts.user_id, userId),
            isNull(chartOfAccounts.deleted_at)
        ))
        .returning({ id: chartOfAccounts.id })

    return result.length > 0
}

const createMany = async (userId: number, data: Omit<NewChartOfAccount, "user_id">[]) => {
    await db.insert(chartOfAccounts).values(
        data.map(item => ({
            user_id: userId,
            name: item.name,
            code: item.code,
            account_type: item.account_type,
            balance: item.balance ?? 0
        }))
    );
}

export default {
    findById,
    findByIdAndUserId,
    update,
    softDelete,
    findByName,
    getByUserId,
    countByUserId,
    findByCode,
    create,
    createMany,
	query,
	countQuery,
	countAll
}
