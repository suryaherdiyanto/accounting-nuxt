import { z } from 'zod'
import coaService, { sortableColumns } from '~~/server/services/coa.service'
import { SortOrder } from '~~/server/types/sort'

const querySchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	per_page: z.coerce.number().int().min(1).max(100).default(15),
	search: z.string().trim().optional(),
	sort: z.enum(sortableColumns).optional(),
	order: z.enum(SortOrder).default(SortOrder.ASC),
})

export default defineEventHandler(async (event) => {
	const { user } = await requireUserSession(event)

	const parsed = querySchema.safeParse(getQuery(event))
	if (!parsed.success) {
		throw createError({ statusCode: 422, message: 'Parameter tidak valid' })
	}

	const { page, per_page, search, sort, order } = parsed.data

	return await coaService.paginate(user.id, page, per_page, {
		search,
		sort: sort ? { column: sort, direction: order } : undefined,
	})
})
