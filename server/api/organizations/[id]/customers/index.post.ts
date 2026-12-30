import customerService from '~~/server/services/customer.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { toCustomerResponse } from '~~/server/utils/responses/customer'
import { toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)

	try {
		const customer = await customerService.create(organizationId, await readBody(event))
		setResponseStatus(event, 201)
		return toCustomerResponse(customer)
	} catch (error) {
		throw toHttpError(event, error)
	}
})
