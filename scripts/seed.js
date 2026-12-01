// Must stay first: server/database reads the PG_* variables when it is imported
import "dotenv/config"
import { db } from "../server/database"
import { users } from "../server/database/schema"
import coaRepo from "../server/repositories/coa.repository"
import userRepo from "../server/repositories/user.repository"
import { initialChartOfAccounts } from "../server/services/coa.service"

const SEED_EMAIL = "user@example.com"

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

async function seedChartOfAccounts(userId) {
    if (await coaRepo.countByUserId(userId) > 0) {
        console.log("Chart of accounts already exists, skipping")
        return
    }

    await coaRepo.createMany(userId, initialChartOfAccounts)
    console.log(`Seeded ${initialChartOfAccounts.length} chart of accounts`)
}

async function run() {
    console.log("Running seed script...")

    const user = await seedUser()
    await seedChartOfAccounts(user.id)

    console.log("Done.")
}

run()
    .catch((error) => {
        console.error("Seeding failed:", error)
        process.exitCode = 1
    })
    .finally(() => db.$client.end())
