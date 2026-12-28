import coaService from '~~/server/services/coa.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { toCoaResponse } from '~~/server/utils/responses/coa'
import { toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)

	try {
		const coa = await coaService.create(organizationId, await readBody(event))
		setResponseStatus(event, 201)
		return toCoaResponse(coa)
	} catch (error) {
		throw toHttpError(event, error)
	}
})
