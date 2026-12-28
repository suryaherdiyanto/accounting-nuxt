import organizationService from '~~/server/services/organization.service'
import { requireUserId } from '~~/server/utils/auth'
import { decodeId } from '~~/server/utils/hashid'
import { readOrganizationBody } from '~~/server/utils/organization'
import { toOrganizationResponse } from '~~/server/utils/responses/organization'
import { toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const userId = await requireUserId(event)
	const id = decodeId(getRouterParam(event, 'id'))

	if (id === null) {
		throw createError({ statusCode: 404, message: 'Organisasi tidak ditemukan' })
	}

	try {
		return toOrganizationResponse(await organizationService.update(userId, id, await readOrganizationBody(event)))
	} catch (error) {
		throw toHttpError(error)
	}
})
