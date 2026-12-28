import { Organization } from "../database/schema";
import businessSectorRepo from "../repositories/business_sector.repository";
import countryRepo from "../repositories/country.repository";
import currencyRepo from "../repositories/currency.repository";
import organizationRepo from "../repositories/organization.repository";
import timezoneRepo from "../repositories/timezone.repository";
import { OrganizationInput, organizationSchema } from "../schemas/organization";
import { NotFoundError, ValidationError } from "../utils/errors";

const parseInput = (input: unknown): OrganizationInput => {
    const result = organizationSchema.safeParse(input)

    if (!result.success) {
        const errors: Record<string, string> = {}
        for (const issue of result.error.issues) {
            const field = String(issue.path[0] ?? "form")
            // keep the first message per field
            errors[field] ??= issue.message
        }
        throw new ValidationError(errors)
    }

    return result.data
}

// The tables have no foreign keys, so the references are checked here
const assertReferencesExist = async (data: OrganizationInput) => {
    const [sector, country, currency, timezone] = await Promise.all([
        businessSectorRepo.exists(data.sector_id),
        countryRepo.exists(data.country_id),
        currencyRepo.exists(data.currency_id),
        timezoneRepo.exists(data.timezone_id),
    ])
    const errors: Record<string, string> = {}

    if (!sector) errors.sector_id = "Sektor bisnis tidak ditemukan"
    if (!country) errors.country_id = "Negara tidak ditemukan"
    if (!currency) errors.currency_id = "Mata uang tidak ditemukan"
    if (!timezone) errors.timezone_id = "Zona waktu tidak ditemukan"

    if (Object.keys(errors).length) throw new ValidationError(errors)
}

const toColumns = (data: OrganizationInput) => ({
    ...data,
    fiscal_month_start: String(data.fiscal_month_start),
    fiscal_year_start: String(data.fiscal_year_start),
    fiscal_month_end: String(data.fiscal_month_end),
    fiscal_year_end: String(data.fiscal_year_end)
})

const create = async (userId: number, input: unknown): Promise<Organization> => {
    const data = parseInput(input)
    await assertReferencesExist(data)

    const organization = await organizationRepo.create(userId, toColumns(data))
    if (!organization) throw new Error("Gagal menyimpan organisasi")

    return organization
}

const getByUserId = async (userId: number): Promise<{ owned: Organization[], joined: Organization[] }> => {
    const [owned, joined] = await Promise.all([organizationRepo.getOwned(userId), organizationRepo.getJoined(userId)])

    return { owned, joined }
}

// Same error whether it doesn't exist or belongs to others, so ids can't be probed
const findAccessible = async (userId: number, id: number): Promise<Organization> => {
    const organization = await organizationRepo.findById(id)

    if (!organization || (organization.user_id !== userId && !await organizationRepo.isMember(userId, id))) {
        throw new NotFoundError("Organisasi tidak ditemukan")
    }

    return organization
}

// Owner only, for a member it is the same as an organization that doesn't exist
const update = async (userId: number, id: number, input: unknown): Promise<Organization> => {
    const data = parseInput(input)

    if ((await organizationRepo.findById(id))?.user_id !== userId) throw new NotFoundError("Organisasi tidak ditemukan")
    await assertReferencesExist(data)

    const organization = await organizationRepo.update(userId, id, toColumns(data))
    if (!organization) throw new NotFoundError("Organisasi tidak ditemukan")

    return organization
}

// Owner only, see `update`
const remove = async (userId: number, id: number): Promise<void> => {
    if (!await organizationRepo.softDelete(userId, id)) throw new NotFoundError("Organisasi tidak ditemukan")
}

const getOptions = async () => {
    const [sectors, countries, currencies, timezones] = await Promise.all([
        businessSectorRepo.findAll(),
        countryRepo.findAll(),
        currencyRepo.findAll(),
        timezoneRepo.findAll(),
    ])

    return { sectors, countries, currencies, timezones }
}

export default {
    create,
    getByUserId,
    findAccessible,
    update,
    remove,
    getOptions
}
