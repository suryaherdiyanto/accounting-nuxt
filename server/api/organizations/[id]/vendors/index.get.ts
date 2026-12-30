import { querySchema } from '~~/server/schemas/vendor'
import vendorService from '~~/server/services/vendor.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { toVendorResponse } from '~~/server/utils/responses/vendor'
import { httpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)

	const parsed = querySchema.safeParse(getQuery(event))
	if (!parsed.success) {
		throw httpError(event, 422, 'errors.invalidQuery')
	}

	const { page, per_page, search } = parsed.data

	const result = await vendorService.paginate(organizationId, page, per_page, { search })

	return { ...result, items: result.items.map(toVendorResponse) }
})
