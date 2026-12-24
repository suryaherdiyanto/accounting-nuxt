import { loginSchema } from '~~/server/schemas/auth'
import userService from '~~/server/services/user.service'
import { encodeId } from '~~/server/utils/hashid'

export default defineEventHandler(async (event) => {
	const parsed = loginSchema.safeParse(await readBody(event))
	if (!parsed.success) {
		throw createError({ statusCode: 422, message: parsed.error.issues[0]?.message })
	}

	const user = await userService.findByEmail(parsed.data.email)

	if (!user) {
		throw createError({ statusCode: 401, message: 'Email tidak terdaftar' })
	}

	// The session is readable by the client, so only what it needs and no real id
	await replaceUserSession(event, { user: { id: encodeId(user.id), email: user.email } })

	return { ok: true }
})
