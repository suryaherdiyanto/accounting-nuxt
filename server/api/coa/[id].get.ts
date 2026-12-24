import coaService from '~~/server/services/coa.service'
import { requireUserId } from '~~/server/utils/auth'
import { toCoaResponse } from '~~/server/utils/responses/coa'
import { decodeId } from '~~/server/utils/hashid'

export default defineEventHandler(async (event) => {
	const userId = await requireUserId(event)
	const id = decodeId(getRouterParam(event, 'id'))

	const coa = id !== null ? await coaService.findByIdAndUserId(userId, id) : null
	if (!coa) {
		throw createError({ statusCode: 404, message: 'Akun tidak ditemukan' })
	}

	return toCoaResponse(coa)
})
