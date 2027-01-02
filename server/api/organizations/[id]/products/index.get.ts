import { querySchema } from '~~/server/schemas/product'
import productService from '~~/server/services/product.service'
import { decodeId } from '~~/server/utils/hashid'
import { requireOrganizationId } from '~~/server/utils/organization'
import { toProductResponse } from '~~/server/utils/responses/product'
import { httpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)

	const parsed = querySchema.safeParse(getQuery(event))
	if (!parsed.success) {
		throw httpError(event, 422, 'errors.invalidQuery')
	}

	const { page, per_page, search, category, type, sort, order } = parsed.data
	// No category has id 0, so an invalid one gives an empty list instead of an unfiltered one
	const categoryIds = category ? category.split(',').map(id => decodeId(id) ?? 0) : undefined

	const result = await productService.paginate(organizationId, page, per_page, {
		search,
		categoryIds,
		productType: type,
		sort: sort ? { column: sort, direction: order } : undefined,
	})

	return { ...result, items: result.items.map(toProductResponse) }
})
