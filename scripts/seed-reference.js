// Must stay first: server/database reads the PG_* variables when it is imported
import "dotenv/config"
import { db } from "../server/database"
import countryService from "../server/services/country.service"
import currencyService from "../server/services/currency.service"

async function run() {
    console.log("Seeding reference data...")

    console.log(`Seeded ${await countryService.seed()} countries`)
    console.log(`Seeded ${await currencyService.seed()} currencies`)

    console.log("Done.")
}

run()
    .catch((error) => {
        console.error("Seeding failed:", error)
        process.exitCode = 1
    })
    .finally(() => db.$client.end())
