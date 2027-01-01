import customerService from '~~/server/services/customer.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { toCustomerResponse } from '~~/server/utils/responses/customer'
import { decodeId } from '~~/server/utils/hashid'
import { httpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)
	const id = decodeId(getRouterParam(event, 'recordId'))

	const customer = id !== null ? await customerService.findByIdAndOrganizationId(organizationId, id) : null
	if (!customer) {
		throw httpError(event, 404, 'errors.customer.notFound')
	}

	return toCustomerResponse(customer)
})
