import { ChartOfAccount, chartOfAccounts } from "../database/schema";
import { db } from "../database";
import { eq } from "drizzle-orm";

type NewChartOfAccount = {
    name: string,
    code: string,
    account_type: "Assets" | "Liabilities" | "Equity" | "Income" | "Expenses",
    balance?: number
}

const findById = async (id: number): Promise<ChartOfAccount | null> => {
    const coa = await db.query.chartOfAccounts.findFirst({
        where: {
            id: id
        }
    })

    return coa || null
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
    createMany
}