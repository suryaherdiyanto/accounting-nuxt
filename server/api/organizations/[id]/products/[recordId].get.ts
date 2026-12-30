import productService from '~~/server/services/product.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { toProductResponse } from '~~/server/utils/responses/product'
import { decodeId } from '~~/server/utils/hashid'
import { httpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)
	const id = decodeId(getRouterParam(event, 'recordId'))

	const product = id !== null ? await productService.findByIdAndOrganizationId(organizationId, id) : null
	if (!product) {
		throw httpError(event, 404, 'errors.product.notFound')
	}

	return toProductResponse(product)
})
