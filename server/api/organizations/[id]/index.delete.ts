import organizationService from '~~/server/services/organization.service'
import { requireUserId } from '~~/server/utils/auth'
import { decodeId } from '~~/server/utils/hashid'
import { httpError, toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const userId = await requireUserId(event)
	const id = decodeId(getRouterParam(event, 'id'))

	if (id === null) {
		throw httpError(event, 404, 'errors.organization.notFound')
	}

	try {
		await organizationService.remove(userId, id)
		return { ok: true }
	} catch (error) {
		throw toHttpError(event, error)
	}
})
