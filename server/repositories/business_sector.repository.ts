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

export default {
    findAllNames,
    createMany
}
