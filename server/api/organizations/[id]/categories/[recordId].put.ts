import categoryService from '~~/server/services/category.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { toCategoryResponse } from '~~/server/utils/responses/category'
import { decodeId } from '~~/server/utils/hashid'
import { toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)
	const id = decodeId(getRouterParam(event, 'recordId'))

	if (id === null) {
		throw createError({ statusCode: 404, message: 'Kategori tidak ditemukan' })
	}

	try {
		return toCategoryResponse(await categoryService.update(organizationId, id, await readBody(event)))
	} catch (error) {
		throw toHttpError(error)
	}
})
