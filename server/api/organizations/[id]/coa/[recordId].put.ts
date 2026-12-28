import coaService from '~~/server/services/coa.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { toCoaResponse } from '~~/server/utils/responses/coa'
import { decodeId } from '~~/server/utils/hashid'
import { httpError, toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)
	const id = decodeId(getRouterParam(event, 'recordId'))

	if (id === null) {
		throw httpError(event, 404, 'errors.coa.notFound')
	}

	try {
		return toCoaResponse(await coaService.update(organizationId, id, await readBody(event)))
	} catch (error) {
		throw toHttpError(event, error)
	}
})
