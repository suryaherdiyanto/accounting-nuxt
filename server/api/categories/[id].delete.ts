import categoryService from '~~/server/services/category.service'
import { requireUserId } from '~~/server/utils/auth'
import { decodeId } from '~~/server/utils/hashid'
import { toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const userId = await requireUserId(event)
	const id = decodeId(getRouterParam(event, 'id'))

	if (id === null) {
		throw createError({ statusCode: 404, message: 'Kategori tidak ditemukan' })
	}

	try {
		await categoryService.remove(userId, id)
		return { ok: true }
	} catch (error) {
		throw toHttpError(error)
	}
})
