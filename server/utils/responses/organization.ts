import { OrganizationWithRelations } from '~~/server/repositories/organization.repository'
import { encodeId } from '../hashid'
import { Organization } from '~~/server/database/schema'

// What the client gets: obfuscated id, without the owner and the other internal ids
export const toOrganizationResponse = ({ id, name, description, userId, email, phone, country, currency }: OrganizationWithRelations) => ({
	id: encodeId(id),
	name,
	description,
	email,
	phone,
	userId: encodeId(userId),
	country: country ? { ...country, id: encodeId(country.id) } : null,
	currency: currency ? { ...currency, id: encodeId(currency.id) } : null,
})

// Also what the edit form needs, `is_owner` tells whether the user may edit it
export const toOrganizationDetailResponse = (organization: OrganizationWithRelations, userId: number) => ({
	...toOrganizationResponse(organization),
	sectorId: encodeId(organization.sectorId),
	countryId: encodeId(organization.countryId),
	currencyId: encodeId(organization.currencyId),
	timezoneId: encodeId(organization.timezoneId),
	fiscalDate: organization.fiscalDate,
	fiscalMonth: organization.fiscalMonth,
	is_owner: organization.userId === userId,
})

export const toBaseOrganizationResponse = ({ id, name, description, userId, email, phone, countryId, currencyId }: Organization) => ({
	id: encodeId(id),
	name,
	description,
	email,
	phone,
	userId: encodeId(userId),
})