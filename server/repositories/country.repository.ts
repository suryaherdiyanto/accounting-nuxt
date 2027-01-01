import { eq } from "drizzle-orm";
import { db } from "../database";
import { Country, countries } from "../database/schema";

export type CreateCountry = Pick<Country, "name" | "codeIso" | "dialCode">

const findAllCodes = async (): Promise<Pick<Country, "codeIso" | "dialCode">[]> => {
    return await db.query.countries.findMany({
        columns: { codeIso: true, dialCode: true }
    })
}

const updateDialCode = async (codeIso: string, dialCode: string) => {
    await db.update(countries).set({ dialCode, updatedAt: new Date() }).where(eq(countries.codeIso, codeIso))
}

const createMany = async (data: CreateCountry[]) => {
    await db.insert(countries).values(data)
}

const findAll = async () => {
    return await db.query.countries.findMany({
        columns: { id: true, name: true, dialCode: true },
        orderBy: { name: "asc" }
    })
}

const findAllDialCodes = async (): Promise<Pick<Country, "name" | "dialCode">[]> => {
    return await db.query.countries.findMany({
        columns: { name: true, dialCode: true },
        where: { dialCode: { ne: "" } },
        orderBy: { name: "asc" }
    })
}

const findDialCodeById = async (id: number): Promise<string | null> => {
    const result = await db.query.countries.findFirst({ columns: { dialCode: true }, where: { id: id } })

    return result?.dialCode ?? null
}

const exists = async (id: number): Promise<boolean> => {
    return !!await db.query.countries.findFirst({ columns: { id: true }, where: { id: id } })
}

export default {
    findAll,
    exists,
    findAllCodes,
    findAllDialCodes,
    findDialCodeById,
    createMany,
    updateDialCode
}
