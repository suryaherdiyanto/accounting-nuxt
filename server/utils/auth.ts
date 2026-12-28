import { decodeId } from './hashid'
import type { H3Event } from 'h3'
import { httpError } from './errors'

// The session holds the obfuscated user id, returns the real one for the services
export const requireUserId = async (event: H3Event): Promise<number> => {
	const { user } = await requireUserSession(event)
	const id = decodeId(user.id)

	// e.g. a session made before ids were obfuscated, or after the salt changed
	if (id === null) {
		await clearUserSession(event)
		throw httpError(event, 401, 'errors.sessionExpired')
	}

	return id
}
