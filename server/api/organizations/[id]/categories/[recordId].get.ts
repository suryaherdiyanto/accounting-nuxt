import categoryService from '~~/server/services/category.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { toCategoryResponse } from '~~/server/utils/responses/category'
import { decodeId } from '~~/server/utils/hashid'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)
	const id = decodeId(getRouterParam(event, 'recordId'))

	const category = id !== null ? await categoryService.findByIdAndOrganizationId(organizationId, id) : null
	if (!category) {
		throw createError({ statusCode: 404, message: 'Kategori tidak ditemukan' })
	}

	return toCategoryResponse(category)
})
