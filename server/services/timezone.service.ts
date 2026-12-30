import source from "../../storage/data/timezones.json";
import timezoneRepo, { CreateTimezone } from "../repositories/timezone.repository";

export const initialTimezones: CreateTimezone[] = source.map(({ timezone, utc_offset }) => ({ name: timezone, utcOffset: utc_offset }))

// Only inserts the names that are not stored yet, so it is safe to run again
const seed = async (data: CreateTimezone[] = initialTimezones): Promise<number> => {
    const existing = new Set(await timezoneRepo.findAllNames())
    const missing = data.filter(item => !existing.has(item.name))

    if (missing.length) await timezoneRepo.createMany(missing)

    return missing.length
}

export default {
    initialTimezones,
    seed
}
