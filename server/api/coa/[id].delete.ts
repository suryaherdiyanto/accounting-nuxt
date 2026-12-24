import coaService from '~~/server/services/coa.service'
import { requireUserId } from '~~/server/utils/auth'
import { decodeId } from '~~/server/utils/hashid'
import { toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const userId = await requireUserId(event)
	const id = decodeId(getRouterParam(event, 'id'))

	if (id === null) {
		throw createError({ statusCode: 404, message: 'Akun tidak ditemukan' })
	}

	try {
		await coaService.remove(userId, id)
		return { ok: true }
	} catch (error) {
		throw toHttpError(error)
	}
})
