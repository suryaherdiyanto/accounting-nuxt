import { requireOrganization } from '~~/server/utils/organization'

export default defineEventHandler(async (event) => {
	const organization = await requireOrganization(event)

	return toOrganizationResponse(organization)
})
