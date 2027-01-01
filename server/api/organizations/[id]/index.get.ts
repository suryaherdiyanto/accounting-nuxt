import countryService from '~~/server/services/country.service'
import currencyService from '~~/server/services/currency.service'
import { requireUserId } from '~~/server/utils/auth'
import { requireOrganization } from '~~/server/utils/organization'
import { toOrganizationDetailResponse } from '~~/server/utils/responses/organization'

export default defineEventHandler(async (event) => {
	const organization = await requireOrganization(event)

	const userId = await requireUserId(event)
	const [dialCode, currency] = await Promise.all([
		countryService.getDialCode(organization.countryId),
		currencyService.getById(organization.currencyId),
	])

	return toOrganizationDetailResponse(organization, userId, { dialCode, currency })
})
