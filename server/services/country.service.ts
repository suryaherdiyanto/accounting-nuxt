import source from "../../storage/data/countries.json";
import countryRepo, { CreateCountry } from "../repositories/country.repository";

export const initialCountries: CreateCountry[] = source.countries.map(({ name, code, dial_code }) => ({ name, codeIso: code, dialCode: dial_code }))

// Inserts the codes that are not stored yet and fills in the empty dial codes, so it is safe to run again.
// Returns how many countries were written
const seed = async (data: CreateCountry[] = initialCountries): Promise<number> => {
    const existing = new Map((await countryRepo.findAllCodes()).map(item => [item.codeIso, item.dialCode]))
    const missing = data.filter(item => !existing.has(item.codeIso))
    const withoutDialCode = data.filter(item => existing.get(item.codeIso) === "")

    if (missing.length) await countryRepo.createMany(missing)

    for (const { codeIso, dialCode } of withoutDialCode) {
        await countryRepo.updateDialCode(codeIso, dialCode)
    }

    return missing.length + withoutDialCode.length
}

// One entry per dial code, with the names of the countries that share it, e.g. 'Canada, United States' for +1
const getDialCodes = async (): Promise<{ dialCode: string, name: string }[]> => {
    const names = new Map<string, string[]>()

    for (const { dialCode, name } of await countryRepo.findAllDialCodes()) {
        names.set(dialCode, [...names.get(dialCode) ?? [], name])
    }

    return Array.from(names, ([dialCode, countries]) => ({ dialCode, name: countries.join(", ") }))
}

// Empty when the country is unknown or has no dial code
const getDialCode = async (id: number): Promise<string> => await countryRepo.findDialCodeById(id) ?? ""

export default {
    initialCountries,
    seed,
    getDialCodes,
    getDialCode
}
