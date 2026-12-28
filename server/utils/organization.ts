import type { H3Event } from 'h3'
import type { Organization } from '../database/schema'
import organizationService from '../services/organization.service'
import { requireUserId } from './auth'
import { toHttpError } from './errors'
import { decodeId } from './hashid'

// The organization of the `[id]` in the URL, 404 unless the user owns it or is a member
export const requireOrganization = async (event: H3Event): Promise<Organization> => {
	const userId = await requireUserId(event)
	const id = decodeId(getRouterParam(event, 'id'))

	if (id === null) {
		throw createError({ statusCode: 404, message: 'Organisasi tidak ditemukan' })
	}

	try {
		return await organizationService.findAccessible(userId, id)
	} catch (error) {
		throw toHttpError(error)
	}
}

export const requireOrganizationId = async (event: H3Event): Promise<number> => (await requireOrganization(event)).id

// Body of the organization form with its ids decoded, the service rejects the invalid ones (null)
export const readOrganizationBody = async (event: H3Event) => {
	const body = await readBody(event)

	return {
		...body,
		sector_id: decodeId(body?.sector_id),
		country_id: decodeId(body?.country_id),
		currency_id: decodeId(body?.currency_id),
		timezone_id: decodeId(body?.timezone_id),
	}
}
