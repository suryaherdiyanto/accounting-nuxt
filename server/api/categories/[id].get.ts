import categoryService from '~~/server/services/category.service'
import { requireUserId } from '~~/server/utils/auth'
import { toCategoryResponse } from '~~/server/utils/responses/category'
import { decodeId } from '~~/server/utils/hashid'

export default defineEventHandler(async (event) => {
	const userId = await requireUserId(event)
	const id = decodeId(getRouterParam(event, 'id'))

	const category = id !== null ? await categoryService.findByIdAndUserId(userId, id) : null
	if (!category) {
		throw createError({ statusCode: 404, message: 'Kategori tidak ditemukan' })
	}

	return toCategoryResponse(category)
})
