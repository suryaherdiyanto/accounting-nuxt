import { querySchema } from '~~/server/schemas/coa'
import coaService from '~~/server/services/coa.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { toCoaResponse } from '~~/server/utils/responses/coa'
import { httpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)

	const parsed = querySchema.safeParse(getQuery(event))
	if (!parsed.success) {
		throw httpError(event, 422, 'errors.invalidQuery')
	}

	const { page, per_page, search, sort, order } = parsed.data

	const result = await coaService.paginate(organizationId, page, per_page, {
		search,
		sort: sort ? { column: sort, direction: order } : undefined,
	})

	return { ...result, items: result.items.map(toCoaResponse) }
})
