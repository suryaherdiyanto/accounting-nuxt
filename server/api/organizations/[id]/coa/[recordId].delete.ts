import coaService from '~~/server/services/coa.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { decodeId } from '~~/server/utils/hashid'
import { toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)
	const id = decodeId(getRouterParam(event, 'recordId'))

	if (id === null) {
		throw createError({ statusCode: 404, message: 'Akun tidak ditemukan' })
	}

	try {
		await coaService.remove(organizationId, id)
		return { ok: true }
	} catch (error) {
		throw toHttpError(error)
	}
})
