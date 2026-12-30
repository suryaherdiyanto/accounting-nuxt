// Must stay first: server/database reads the PG_* variables when it is imported
import "dotenv/config"
import { db } from "../server/database"
import { users } from "../server/database/schema"
import categoryRepo from "../server/repositories/category.repository"
import businessSectorRepo from "../server/repositories/business_sector.repository"
import countryRepo from "../server/repositories/country.repository"
import currencyRepo from "../server/repositories/currency.repository"
import timezoneRepo from "../server/repositories/timezone.repository"
import organizationService from "../server/services/organization.service"
import coaRepo from "../server/repositories/coa.repository"
import userRepo from "../server/repositories/user.repository"
import { initialCategories } from "../server/services/category.service"
import { initialChartOfAccounts } from "../server/services/coa.service"

const SEED_EMAIL = "test@example.com"

async function seedUser() {
    const existing = await userRepo.findByEmail(SEED_EMAIL)
    if (existing) {
        console.log("User already exists, skipping:", existing.email)
        return existing
    }

    const [user] = await db.insert(users).values({
        email: SEED_EMAIL,
        verifiedAt: new Date()
    }).returning()

    console.log("Seeded user:", user.email)
    return user
}

async function seedOrganization(userId) {
    const { owned } = await organizationService.getByUserId(userId)
    if (owned[0]) {
        console.log("Organization already exists, skipping:", owned[0].name)
        return owned[0]
    }

    const [sectors, countries, currencies, timezones] = await Promise.all([
        businessSectorRepo.findAll(), countryRepo.findAll(), currencyRepo.findAll(), timezoneRepo.findAll()
    ])
    const sector = sectors[0]
    const country = countries.find(item => item.name === "Indonesia")
    const currency = currencies.find(item => item.code === "IDR")
    const timezone = timezones.find(item => item.name === "Asia/Jakarta")
    if (!sector || !country || !currency || !timezone) {
        throw new Error("Reference data is missing, run `npm run db:seed:reference` first")
    }

    const organization = await organizationService.create(userId, {
        name: "Organisasi Contoh",
        sectorId: sector.id,
        countryId: country.id,
        currencyId: currency.id,
        timezoneId: timezone.id,
        fiscalMonthStart: 1,
        fiscalYearStart: new Date().getFullYear(),
        fiscalMonthEnd: 12,
        fiscalYearEnd: new Date().getFullYear(),
    })

    console.log("Seeded organization:", organization.name)
    return organization
}

async function seedChartOfAccounts(organizationId) {
    if (await coaRepo.countByOrganizationId(organizationId) > 0) {
        console.log("Chart of accounts already exists, skipping")
        return
    }

    await coaRepo.createMany(organizationId, initialChartOfAccounts)
    console.log(`Seeded ${initialChartOfAccounts.length} chart of accounts`)
}

async function seedCategories(organizationId) {
    if (await categoryRepo.countByOrganizationId(organizationId) > 0) {
        console.log("Categories already exist, skipping")
        return
    }

    await categoryRepo.createMany(organizationId, initialCategories)
    console.log(`Seeded ${initialCategories.length} categories`)
}

async function run() {
    console.log("Running seed script...")

    const user = await seedUser()
    const organization = await seedOrganization(user.id)
    await seedChartOfAccounts(organization.id)
    await seedCategories(organization.id)

    console.log("Done.")
}

run()
    .catch((error) => {
        console.error("Seeding failed:", error)
        process.exitCode = 1
    })
    .finally(() => db.$client.end())
