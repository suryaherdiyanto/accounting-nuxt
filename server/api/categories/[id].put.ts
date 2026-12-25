import categoryService from '~~/server/services/category.service'
import { requireUserId } from '~~/server/utils/auth'
import { toCategoryResponse } from '~~/server/utils/responses/category'
import { decodeId } from '~~/server/utils/hashid'
import { toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const userId = await requireUserId(event)
	const id = decodeId(getRouterParam(event, 'id'))

	if (id === null) {
		throw createError({ statusCode: 404, message: 'Kategori tidak ditemukan' })
	}

	try {
		return toCategoryResponse(await categoryService.update(userId, id, await readBody(event)))
	} catch (error) {
		throw toHttpError(error)
	}
})
