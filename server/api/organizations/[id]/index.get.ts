import countryService from '~~/server/services/country.service'
import { requireUserId } from '~~/server/utils/auth'
import { requireOrganization } from '~~/server/utils/organization'
import { toOrganizationDetailResponse } from '~~/server/utils/responses/organization'

export default defineEventHandler(async (event) => {
	const organization = await requireOrganization(event)

	return toOrganizationDetailResponse(organization, await requireUserId(event), await countryService.getDialCode(organization.countryId))
})
