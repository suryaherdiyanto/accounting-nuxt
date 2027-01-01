import { OrganizationWithRelations } from '~~/server/repositories/organization.repository'
import { encodeId } from '../hashid'
import { Organization } from '~~/server/database/schema'

// What the client gets, with every id obfuscated
export const toOrganizationResponse = ({ id, name, description, userId, email, phone, sectorId, countryId, currencyId, timezoneId, fiscalDate, fiscalMonth, country, currency }: OrganizationWithRelations) => ({
	id: encodeId(id),
	name,
	description,
	email,
	phone,
	userId: encodeId(userId),
	sectorId: encodeId(sectorId),
	countryId: encodeId(countryId),
	currencyId: encodeId(currencyId),
	timezoneId: encodeId(timezoneId),
	fiscalDate,
	fiscalMonth,
	country: country ? { ...country, id: encodeId(country.id) } : null,
	currency: currency ? { ...currency, id: encodeId(currency.id) } : null,
})

export const toBaseOrganizationResponse = ({ id, name, description, userId, email, phone, countryId, currencyId }: Organization) => ({
	id: encodeId(id),
	name,
	description,
	email,
	phone,
	userId: encodeId(userId),
})