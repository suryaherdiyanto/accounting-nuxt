import coaService from '~~/server/services/coa.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { toCoaResponse } from '~~/server/utils/responses/coa'
import { decodeId } from '~~/server/utils/hashid'
import { httpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)
	const id = decodeId(getRouterParam(event, 'recordId'))

	const coa = id !== null ? await coaService.findByIdAndOrganizationId(organizationId, id) : null
	if (!coa) {
		throw httpError(event, 404, 'errors.coa.notFound')
	}

	return toCoaResponse(coa)
})
