import { db } from "../database";
import { Timezone, timezones } from "../database/schema";

export type CreateTimezone = Pick<Timezone, "name" | "utc_offset">

const findAllNames = async (): Promise<(string | null)[]> => {
    const result = await db.query.timezones.findMany({
        columns: { name: true }
    })

    return result.map(item => item.name)
}

const createMany = async (data: CreateTimezone[]) => {
    await db.insert(timezones).values(data)
}

const findAll = async () => {
    return await db.query.timezones.findMany({
        columns: { id: true, name: true },
        orderBy: { name: "asc" }
    })
}

const exists = async (id: number): Promise<boolean> => {
    return !!await db.query.timezones.findFirst({ columns: { id: true }, where: { id: id } })
}

export default {
    findAll,
    exists,
    findAllNames,
    createMany
}
