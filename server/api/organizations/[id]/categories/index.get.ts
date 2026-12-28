import { querySchema } from '~~/server/schemas/category'
import categoryService from '~~/server/services/category.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { toCategoryResponse } from '~~/server/utils/responses/category'
import { httpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)

	const parsed = querySchema.safeParse(getQuery(event))
	if (!parsed.success) {
		throw httpError(event, 422, 'errors.invalidQuery')
	}

	const { page, per_page, search } = parsed.data

	const result = await categoryService.paginate(organizationId, page, per_page, { search })

	return { ...result, items: result.items.map(toCategoryResponse) }
})
