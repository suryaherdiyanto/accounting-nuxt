import type { Currency, Organization } from '../../database/schema'
import { encodeId } from '../hashid'

// What the client gets: obfuscated id, without the owner and the other internal ids
export const toOrganizationResponse = ({ id, name, description, email, phone }: Organization) => ({
	id: encodeId(id),
	name,
	description,
	email,
	phone,
})

// Also what the edit form needs, `is_owner` tells whether the user may edit it.
// `dialCode` is that of the country, the default of the phone inputs, and `currency` is the one of the organization
export const toOrganizationDetailResponse = (organization: Organization, userId: number, { dialCode, currency }: { dialCode: string, currency: Pick<Currency, 'code' | 'symbol'> | null }) => ({
	...toOrganizationResponse(organization),
	sectorId: encodeId(organization.sectorId),
	countryId: encodeId(organization.countryId),
	currencyId: encodeId(organization.currencyId),
	timezoneId: encodeId(organization.timezoneId),
	fiscalMonthStart: organization.fiscalMonthStart,
	fiscalYearStart: organization.fiscalYearStart,
	fiscalMonthEnd: organization.fiscalMonthEnd,
	fiscalYearEnd: organization.fiscalYearEnd,
	is_owner: organization.userId === userId,
	dialCode,
	currency,
})
