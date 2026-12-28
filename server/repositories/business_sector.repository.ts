import { db } from "../database";
import { BusinessSector, businessSectors } from "../database/schema";

export type CreateBusinessSector = Pick<BusinessSector, "name" | "description">

const findAllNames = async (): Promise<string[]> => {
    const result = await db.query.businessSectors.findMany({
        columns: { name: true }
    })

    return result.map(item => item.name)
}

const createMany = async (data: CreateBusinessSector[]) => {
    await db.insert(businessSectors).values(data)
}

const findAll = async () => {
    return await db.query.businessSectors.findMany({
        columns: { id: true, name: true },
        orderBy: { name: "asc" }
    })
}

const exists = async (id: number): Promise<boolean> => {
    return !!await db.query.businessSectors.findFirst({ columns: { id: true }, where: { id: id } })
}

export default {
    findAll,
    exists,
    findAllNames,
    createMany
}
