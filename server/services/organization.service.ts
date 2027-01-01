import { Organization } from "../database/schema";
import businessSectorRepo from "../repositories/business_sector.repository";
import countryRepo from "../repositories/country.repository";
import currencyRepo from "../repositories/currency.repository";
import organizationRepo, { OrganizationWithRelations } from "../repositories/organization.repository";
import timezoneRepo from "../repositories/timezone.repository";
import { OrganizationInput, organizationSchema } from "../schemas/organization";
import { NotFoundError, ValidationError } from "../utils/errors";

const parseInput = (input: unknown): OrganizationInput => {
    const result = organizationSchema.safeParse(input)

    if (!result.success) {
        throw ValidationError.fromZod(result.error)
    }

    return result.data
}

// The tables have no foreign keys, so the references are checked here
const assertReferencesExist = async (data: OrganizationInput) => {
    const [sector, country, currency, timezone] = await Promise.all([
        businessSectorRepo.exists(data.sectorId),
        countryRepo.exists(data.countryId),
        currencyRepo.exists(data.currencyId),
        timezoneRepo.exists(data.timezoneId),
    ])
    const errors: Record<string, string> = {}

    if (!sector) errors.sectorId = "errors.organization.sectorId.notFound"
    if (!country) errors.countryId = "errors.organization.countryId.notFound"
    if (!currency) errors.currencyId = "errors.organization.currencyId.notFound"
    if (!timezone) errors.timezoneId = "errors.organization.timezoneId.notFound"

    if (Object.keys(errors).length) throw new ValidationError(errors)
}

const toColumns = (data: OrganizationInput) => ({
    ...data,
    fiscalMonthStart: String(data.fiscalMonthStart),
    fiscalYearStart: String(data.fiscalYearStart),
    fiscalMonthEnd: String(data.fiscalMonthEnd),
    fiscalYearEnd: String(data.fiscalYearEnd)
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
const findAccessible = async (userId: number, id: number): Promise<OrganizationWithRelations> => {
    const organization = await organizationRepo.findById(id)

    if (!organization || (organization.userId !== userId && !await organizationRepo.isMember(userId, id))) {
        throw new NotFoundError("errors.organization.notFound")
    }

    return organization
}

// Owner only, for a member it is the same as an organization that doesn't exist
const update = async (userId: number, id: number, input: unknown): Promise<Organization> => {
    const data = parseInput(input)

    if ((await organizationRepo.findById(id))?.userId !== userId) throw new NotFoundError("errors.organization.notFound")
    await assertReferencesExist(data)

    const organization = await organizationRepo.update(userId, id, toColumns(data))
    if (!organization) throw new NotFoundError("errors.organization.notFound")

    return organization
}

// Owner only, see `update`
const remove = async (userId: number, id: number): Promise<void> => {
    if (!await organizationRepo.softDelete(userId, id)) throw new NotFoundError("errors.organization.notFound")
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
