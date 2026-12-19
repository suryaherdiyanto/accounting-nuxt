import coaService from '~~/server/services/coa.service'

export default defineEventHandler(async (event) => {
	const { user } = await requireUserSession(event)
	const id = Number(getRouterParam(event, 'id'))

	const coa = Number.isInteger(id) ? await coaService.findByIdAndUserId(user.id, id) : null
	if (!coa) {
		throw createError({ statusCode: 404, message: 'Akun tidak ditemukan' })
	}

	return coa
})
