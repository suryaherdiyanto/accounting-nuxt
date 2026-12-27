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

export default {
    findAllCodes,
    createMany
}
