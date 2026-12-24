import coaService from '~~/server/services/coa.service'
import { requireUserId } from '~~/server/utils/auth'
import { toCoaResponse } from '~~/server/utils/responses/coa'
import { toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const userId = await requireUserId(event)

	try {
		const coa = await coaService.create(userId, await readBody(event))
		setResponseStatus(event, 201)
		return toCoaResponse(coa)
	} catch (error) {
		throw toHttpError(error)
	}
})
