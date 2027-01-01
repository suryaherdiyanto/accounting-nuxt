import { requireOrganization } from '~~/server/utils/organization'
import { toOrganizationResponse } from '~~/server/utils/responses/organization'

export default defineEventHandler(async (event) => {
	const organization = await requireOrganization(event)

	return toOrganizationResponse(organization)
})
