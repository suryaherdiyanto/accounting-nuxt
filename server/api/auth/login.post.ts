import { loginSchema } from '~~/server/schemas/auth'
import userService from '~~/server/services/user.service'
import { encodeId } from '~~/server/utils/hashid'
import { httpError } from '~~/server/utils/errors'

export default defineEventHandler(async (event) => {
	const parsed = loginSchema.safeParse(await readBody(event))
	if (!parsed.success) {
		throw httpError(event, 422, parsed.error.issues[0]!.message)
	}

	const user = await userService.findByEmail(parsed.data.email)

	if (!user) {
		throw httpError(event, 401, 'errors.auth.unregistered')
	}

	// The session is readable by the client, so only what it needs and no real id
	await replaceUserSession(event, { user: { id: encodeId(user.id), email: user.email } })

	return { ok: true }
})
