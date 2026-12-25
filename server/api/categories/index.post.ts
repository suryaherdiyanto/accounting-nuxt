import categoryService from '~~/server/services/category.service'
import { requireUserId } from '~~/server/utils/auth'
import { toCategoryResponse } from '~~/server/utils/responses/category'
import { toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const userId = await requireUserId(event)

	try {
		const category = await categoryService.create(userId, await readBody(event))
		setResponseStatus(event, 201)
		return toCategoryResponse(category)
	} catch (error) {
		throw toHttpError(error)
	}
})
