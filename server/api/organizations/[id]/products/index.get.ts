import { querySchema } from '~~/server/schemas/product'
import productService from '~~/server/services/product.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { toProductResponse } from '~~/server/utils/responses/product'
import { httpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)

	const parsed = querySchema.safeParse(getQuery(event))
	if (!parsed.success) {
		throw httpError(event, 422, 'errors.invalidQuery')
	}

	const { page, per_page, search } = parsed.data

	const result = await productService.paginate(organizationId, page, per_page, { search })

	return { ...result, items: result.items.map(toProductResponse) }
})
