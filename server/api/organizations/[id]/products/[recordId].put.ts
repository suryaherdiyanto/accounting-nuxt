import productService from '~~/server/services/product.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { readProductBody } from '~~/server/utils/product'
import { toProductResponse } from '~~/server/utils/responses/product'
import { decodeId } from '~~/server/utils/hashid'
import { httpError, toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)
	const id = decodeId(getRouterParam(event, 'recordId'))

	if (id === null) {
		throw httpError(event, 404, 'errors.product.notFound')
	}

	try {
		return toProductResponse(await productService.update(organizationId, id, await readProductBody(event)))
	} catch (error) {
		throw toHttpError(event, error)
	}
})
