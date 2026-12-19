import coaService from '~~/server/services/coa.service'
import { toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const { user } = await requireUserSession(event)
	const id = Number(getRouterParam(event, 'id'))

	if (!Number.isInteger(id)) {
		throw createError({ statusCode: 404, message: 'Akun tidak ditemukan' })
	}

	try {
		await coaService.remove(user.id, id)
		return { ok: true }
	} catch (error) {
		throw toHttpError(error)
	}
})
