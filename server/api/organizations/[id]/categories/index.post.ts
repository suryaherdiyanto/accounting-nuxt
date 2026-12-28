import categoryService from '~~/server/services/category.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { toCategoryResponse } from '~~/server/utils/responses/category'
import { toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)

	try {
		const category = await categoryService.create(organizationId, await readBody(event))
		setResponseStatus(event, 201)
		return toCategoryResponse(category)
	} catch (error) {
		throw toHttpError(event, error)
	}
})
