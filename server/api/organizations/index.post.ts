import organizationService from '~~/server/services/organization.service'
import { requireUserId } from '~~/server/utils/auth'
import { readOrganizationBody } from '~~/server/utils/organization'
import { toOrganizationResponse } from '~~/server/utils/responses/organization'
import { toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const userId = await requireUserId(event)

	try {
		const organization = await organizationService.create(userId, await readOrganizationBody(event))
		setResponseStatus(event, 201)
		return toOrganizationResponse(organization)
	} catch (error) {
		throw toHttpError(event, error)
	}
})
