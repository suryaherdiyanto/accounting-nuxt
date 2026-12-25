import { querySchema } from '~~/server/schemas/category'
import categoryService from '~~/server/services/category.service'
import { requireUserId } from '~~/server/utils/auth'
import { toCategoryResponse } from '~~/server/utils/responses/category'

export default defineEventHandler(async (event) => {
	const userId = await requireUserId(event)

	const parsed = querySchema.safeParse(getQuery(event))
	if (!parsed.success) {
		throw createError({ statusCode: 422, message: 'Parameter tidak valid' })
	}

	const { page, per_page, search } = parsed.data

	const result = await categoryService.paginate(userId, page, per_page, { search })

	return { ...result, items: result.items.map(toCategoryResponse) }
})
