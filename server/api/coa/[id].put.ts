import coaService from '~~/server/services/coa.service'
import { requireUserId } from '~~/server/utils/auth'
import { toCoaResponse } from '~~/server/utils/responses/coa'
import { decodeId } from '~~/server/utils/hashid'
import { toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const userId = await requireUserId(event)
	const id = decodeId(getRouterParam(event, 'id'))

	if (id === null) {
		throw createError({ statusCode: 404, message: 'Akun tidak ditemukan' })
	}

	try {
		return toCoaResponse(await coaService.update(userId, id, await readBody(event)))
	} catch (error) {
		throw toHttpError(error)
	}
})
