import { ChartOfAccount, chartOfAccounts } from "../database/schema";
import { db } from "../database";
import { and, eq, ilike, or } from "drizzle-orm";
import { buildOrder } from "../utils/order";
import { SortOrder } from "../types/sort";

enum ChartOfAccountType {
	Assets = "Assets",
	Liabilities = "Liabilities",
	Equity = "Equity",
	Income = "Income",
	Expenses = "Expenses"
}

type NewChartOfAccount = {
    name: string,
    code: string,
    account_type: ChartOfAccountType,
    balance?: number
}

type ChartOfAccountFilterable = {
	code?: string,
	account_type?: ChartOfAccountType,
}

type ChartOfAccountSearchable = {
	name?: string,
}

type ChartOfAccountSortable = {
	created_at?: SortOrder,
	updated_at?: SortOrder,
	balance?: SortOrder
}

type ChartOfAccountQuery = {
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
            user_id: userId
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
							...conditions,
							ilike (
								chartOfAccounts.name, `%${query.search?.name || ''}%`
							)
						)
					)
					.limit(query.limit)
					.offset(query.offset)
					.orderBy(...orders)
}

const countQuery = async (userId: number, query: ChartOfAccountQuery): Promise<number> => {
	const conditions = query.filter ? Object.entries(query.filter).map(([column, value]) => eq(chartOfAccounts[column as keyof ChartOfAccount], value)) : []

	return await db.$count(chartOfAccounts, 
					and(
						eq(chartOfAccounts.user_id, userId),
						...conditions,
						ilike (
							chartOfAccounts.name, `%${query.search?.name || ''}%`
						)
					)
			)
}

const countByUserId = async (userId: number): Promise<number> => {
    return await db.$count(chartOfAccounts, eq(chartOfAccounts.user_id, userId))
}

const create = async (userId: number, data: NewChartOfAccount): Promise<ChartOfAccount | null> => {
    const result = await db.insert(chartOfAccounts).values({
        user_id: userId,
        name: data.name,
        code: data.code,
        account_type: data.account_type,
        balance: data.balance ?? 0
    }).returning();

    return result[0] || null;
}

const createMany = async (userId: number, data: NewChartOfAccount[]) => {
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
