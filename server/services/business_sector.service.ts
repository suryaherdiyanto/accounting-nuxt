import source from "../../storage/data/sectors.json";
import businessSectorRepo, { CreateBusinessSector } from "../repositories/business_sector.repository";

export const initialBusinessSectors: CreateBusinessSector[] = source.map(({ sector, examples }) => ({ name: sector, description: examples.join(", ") }))

// Only inserts the names that are not stored yet, so it is safe to run again
const seed = async (data: CreateBusinessSector[] = initialBusinessSectors): Promise<number> => {
    const existing = new Set(await businessSectorRepo.findAllNames())
    const missing = data.filter(item => !existing.has(item.name))

    if (missing.length) await businessSectorRepo.createMany(missing)

    return missing.length
}

export default {
    initialBusinessSectors,
    seed
}
