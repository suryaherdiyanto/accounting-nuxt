// Must stay first: server/database reads the PG_* variables when it is imported
import "dotenv/config"
import { db } from "../server/database"
import businessSectorService from "../server/services/business_sector.service"
import countryService from "../server/services/country.service"
import currencyService from "../server/services/currency.service"
import timezoneService from "../server/services/timezone.service"

async function run() {
    console.log("Seeding reference data...")

    console.log(`Seeded ${await countryService.seed()} countries`)
    console.log(`Seeded ${await currencyService.seed()} currencies`)
    console.log(`Seeded ${await businessSectorService.seed()} business sectors`)
    console.log(`Seeded ${await timezoneService.seed()} timezones`)

    console.log("Done.")
}

run()
    .catch((error) => {
        console.error("Seeding failed:", error)
        process.exitCode = 1
    })
    .finally(() => db.$client.end())
