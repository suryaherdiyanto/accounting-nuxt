import vendorService from '~~/server/services/vendor.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { toVendorResponse } from '~~/server/utils/responses/vendor'
import { decodeId } from '~~/server/utils/hashid'
import { httpError, toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)
	const id = decodeId(getRouterParam(event, 'recordId'))

	if (id === null) {
		throw httpError(event, 404, 'errors.vendor.notFound')
	}

	try {
		return toVendorResponse(await vendorService.update(organizationId, id, await readBody(event)))
	} catch (error) {
		throw toHttpError(event, error)
	}
})
