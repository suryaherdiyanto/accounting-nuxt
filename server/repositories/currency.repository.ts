import { db } from "../database";
import { currencies, Currency } from "../database/schema";

export type CreateCurrency = Pick<Currency, "name" | "code" | "symbol">

const findAllCodes = async (): Promise<string[]> => {
    const result = await db.query.currencies.findMany({
        columns: { code: true }
    })

    return result.map(item => item.code)
}

const createMany = async (data: CreateCurrency[]) => {
    await db.insert(currencies).values(data)
}

const findAll = async () => {
    return await db.query.currencies.findMany({
        columns: { id: true, name: true, code: true },
        orderBy: { name: "asc" }
    })
}

const findById = async (id: number): Promise<Pick<Currency, "code" | "symbol"> | null> => {
    const result = await db.query.currencies.findFirst({ columns: { code: true, symbol: true }, where: { id: id } })

    return result || null
}

const exists = async (id: number): Promise<boolean> => {
    return !!await db.query.currencies.findFirst({ columns: { id: true }, where: { id: id } })
}

export default {
    findAll,
    findById,
    exists,
    findAllCodes,
    createMany
}
