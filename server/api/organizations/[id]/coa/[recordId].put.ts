import coaService from '~~/server/services/coa.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { toCoaResponse } from '~~/server/utils/responses/coa'
import { decodeId } from '~~/server/utils/hashid'
import { toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)
	const id = decodeId(getRouterParam(event, 'recordId'))

	if (id === null) {
		throw createError({ statusCode: 404, message: 'Akun tidak ditemukan' })
	}

	try {
		return toCoaResponse(await coaService.update(organizationId, id, await readBody(event)))
	} catch (error) {
		throw toHttpError(error)
	}
})
