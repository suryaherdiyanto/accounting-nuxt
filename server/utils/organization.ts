import type { H3Event } from 'h3'
import type { Organization } from '../database/schema'
import organizationService from '../services/organization.service'
import { requireUserId } from './auth'
import { httpError, toHttpError } from './errors'
import { decodeId } from './hashid'
import { OrganizationWithRelations } from '../repositories/organization.repository'

// The organization of the `[id]` in the URL, 404 unless the user owns it or is a member
export const requireOrganization = async (event: H3Event): Promise<OrganizationWithRelations> => {
	const userId = await requireUserId(event)
	const id = decodeId(getRouterParam(event, 'id'))

	if (id === null) {
		throw httpError(event, 404, 'errors.organization.notFound')
	}

	try {
		return await organizationService.findAccessible(userId, id)
	} catch (error) {
		throw toHttpError(event, error)
	}
}

export const requireOrganizationId = async (event: H3Event): Promise<number> => (await requireOrganization(event)).id

// Body of the organization form with its ids decoded, the service rejects the invalid ones (null)
export const readOrganizationBody = async (event: H3Event) => {
	const body = await readBody(event)

	return {
		...body,
		sectorId: decodeId(body?.sectorId),
		countryId: decodeId(body?.countryId),
		currencyId: decodeId(body?.currencyId),
		timezoneId: decodeId(body?.timezoneId),
	}
}
