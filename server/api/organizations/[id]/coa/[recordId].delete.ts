import coaService from '~~/server/services/coa.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { decodeId } from '~~/server/utils/hashid'
import { httpError, toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)
	const id = decodeId(getRouterParam(event, 'recordId'))

	if (id === null) {
		throw httpError(event, 404, 'errors.coa.notFound')
	}

	try {
		await coaService.remove(organizationId, id)
		return { ok: true }
	} catch (error) {
		throw toHttpError(event, error)
	}
})
