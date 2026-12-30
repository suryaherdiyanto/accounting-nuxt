import vendorService from '~~/server/services/vendor.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { toVendorResponse } from '~~/server/utils/responses/vendor'
import { toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)

	try {
		const vendor = await vendorService.create(organizationId, await readBody(event))
		setResponseStatus(event, 201)
		return toVendorResponse(vendor)
	} catch (error) {
		throw toHttpError(event, error)
	}
})
