import { db } from "../database";
import { Country, countries } from "../database/schema";

export type CreateCountry = Pick<Country, "name" | "code_iso">

const findAllCodes = async (): Promise<string[]> => {
    const result = await db.query.countries.findMany({
        columns: { code_iso: true }
    })

    return result.map(item => item.code_iso)
}

const createMany = async (data: CreateCountry[]) => {
    await db.insert(countries).values(data)
}

export default {
    findAllCodes,
    createMany
}
