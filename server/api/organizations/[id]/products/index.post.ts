import productService from '~~/server/services/product.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { readProductBody } from '~~/server/utils/product'
import { toProductResponse } from '~~/server/utils/responses/product'
import { toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)

	try {
		const product = await productService.create(organizationId, await readProductBody(event))
		setResponseStatus(event, 201)
		return toProductResponse(product)
	} catch (error) {
		throw toHttpError(event, error)
	}
})
