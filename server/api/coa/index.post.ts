import coaService from '~~/server/services/coa.service'
import { toHttpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const { user } = await requireUserSession(event)

	try {
		const coa = await coaService.create(user.id, await readBody(event))
		setResponseStatus(event, 201)
		return coa
	} catch (error) {
		throw toHttpError(error)
	}
})
