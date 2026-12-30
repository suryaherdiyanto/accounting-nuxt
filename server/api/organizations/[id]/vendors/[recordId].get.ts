import vendorService from '~~/server/services/vendor.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { toVendorResponse } from '~~/server/utils/responses/vendor'
import { decodeId } from '~~/server/utils/hashid'
import { httpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)
	const id = decodeId(getRouterParam(event, 'recordId'))

	const vendor = id !== null ? await vendorService.findByIdAndOrganizationId(organizationId, id) : null
	if (!vendor) {
		throw httpError(event, 404, 'errors.vendor.notFound')
	}

	return toVendorResponse(vendor)
})
