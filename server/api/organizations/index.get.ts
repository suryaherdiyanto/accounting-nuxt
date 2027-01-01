import organizationService from '~~/server/services/organization.service'
import { requireUserId } from '~~/server/utils/auth'
import { toBaseOrganizationResponse } from '~~/server/utils/responses/organization'

export default defineEventHandler(async (event) => {
	const { owned, joined } = await organizationService.getByUserId(await requireUserId(event))

	return { owned: owned.map(toBaseOrganizationResponse), joined: joined.map(toBaseOrganizationResponse) }
})
