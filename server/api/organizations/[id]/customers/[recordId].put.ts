import customerService from '~~/server/services/customer.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { toCustomerResponse } from '~~/server/utils/responses/customer'
import { decodeId } from '~~/server/utils/hashid'
import { httpError, toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)
	const id = decodeId(getRouterParam(event, 'recordId'))

	if (id === null) {
		throw httpError(event, 404, 'errors.customer.notFound')
	}

	try {
		return toCustomerResponse(await customerService.update(organizationId, id, await readBody(event)))
	} catch (error) {
		throw toHttpError(event, error)
	}
})
