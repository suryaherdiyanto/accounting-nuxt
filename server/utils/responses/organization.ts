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

export const toBaseOrganizationResponse = ({ id, name, description, userId, email, phone, countryId, currencyId }: Organization) => ({
	id: encodeId(id),
	name,
	description,
	email,
	phone,
	userId: encodeId(userId),
})