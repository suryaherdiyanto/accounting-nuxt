import source from "../../storage/data/currencies.json";
import currencyRepo, { CreateCurrency } from "../repositories/currency.repository";

export const initialCurrencies: CreateCurrency[] = Object.values(source).map(({ name, code, symbol_native }) => ({ name, code, symbol: symbol_native }))

// Only inserts the codes that are not stored yet, so it is safe to run again
const seed = async (data: CreateCurrency[] = initialCurrencies): Promise<number> => {
    const existing = new Set(await currencyRepo.findAllCodes())
    const missing = data.filter(item => !existing.has(item.code))

    if (missing.length) await currencyRepo.createMany(missing)

    return missing.length
}

// Null when the currency is unknown
const getById = async (id: number) => await currencyRepo.findById(id)

export default {
    initialCurrencies,
    seed,
    getById
}
