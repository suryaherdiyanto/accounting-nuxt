import source from "../../storage/data/countries.json";
import countryRepo, { CreateCountry } from "../repositories/country.repository";

export const initialCountries: CreateCountry[] = source.countries.map(({ name, code }) => ({ name, code_iso: code }))

// Only inserts the codes that are not stored yet, so it is safe to run again
const seed = async (data: CreateCountry[] = initialCountries): Promise<number> => {
    const existing = new Set(await countryRepo.findAllCodes())
    const missing = data.filter(item => !existing.has(item.code_iso))

    if (missing.length) await countryRepo.createMany(missing)

    return missing.length
}

export default {
    initialCountries,
    seed
}
