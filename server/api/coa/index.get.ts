import { querySchema } from '~~/server/schemas/coa'
import coaService from '~~/server/services/coa.service'
import { requireUserId } from '~~/server/utils/auth'
import { toCoaResponse } from '~~/server/utils/responses/coa'

export default defineEventHandler(async (event) => {
	const userId = await requireUserId(event)

	const parsed = querySchema.safeParse(getQuery(event))
	if (!parsed.success) {
		throw createError({ statusCode: 422, message: 'Parameter tidak valid' })
	}

	const { page, per_page, search, sort, order } = parsed.data

	const result = await coaService.paginate(userId, page, per_page, {
		search,
		sort: sort ? { column: sort, direction: order } : undefined,
	})

	return { ...result, items: result.items.map(toCoaResponse) }
})
