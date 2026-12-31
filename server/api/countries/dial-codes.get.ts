import countryService from '~~/server/services/country.service'
import { requireUserId } from '~~/server/utils/auth'

// Choices of the dial code on the phone inputs
export default defineEventHandler(async (event) => {
	await requireUserId(event)

	return await countryService.getDialCodes()
})
