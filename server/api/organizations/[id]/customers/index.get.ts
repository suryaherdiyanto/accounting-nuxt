import { querySchema } from '~~/server/schemas/customer'
import customerService from '~~/server/services/customer.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { toCustomerResponse } from '~~/server/utils/responses/customer'
import { httpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)

	const parsed = querySchema.safeParse(getQuery(event))
	if (!parsed.success) {
		throw httpError(event, 422, 'errors.invalidQuery')
	}

	const { page, per_page, search } = parsed.data

	const result = await customerService.paginate(organizationId, page, per_page, { search })

	return { ...result, items: result.items.map(toCustomerResponse) }
})
