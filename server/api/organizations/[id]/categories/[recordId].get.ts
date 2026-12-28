import categoryService from '~~/server/services/category.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { toCategoryResponse } from '~~/server/utils/responses/category'
import { decodeId } from '~~/server/utils/hashid'
import { httpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)
	const id = decodeId(getRouterParam(event, 'recordId'))

	const category = id !== null ? await categoryService.findByIdAndOrganizationId(organizationId, id) : null
	if (!category) {
		throw httpError(event, 404, 'errors.category.notFound')
	}

	return toCategoryResponse(category)
})
