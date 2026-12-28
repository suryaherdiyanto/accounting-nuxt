import type { Organization } from '../../database/schema'
import { encodeId } from '../hashid'

// What the client gets: obfuscated id, without the owner and the other internal ids
export const toOrganizationResponse = ({ id, name, description, email, phone }: Organization) => ({
	id: encodeId(id),
	name,
	description,
	email,
	phone,
})

// Also what the edit form needs, `is_owner` tells whether the user may edit it
export const toOrganizationDetailResponse = (organization: Organization, userId: number) => ({
	...toOrganizationResponse(organization),
	sector_id: encodeId(organization.sector_id),
	country_id: encodeId(organization.country_id),
	currency_id: encodeId(organization.currency_id),
	timezone_id: encodeId(organization.timezone_id),
	fiscal_month_start: organization.fiscal_month_start,
	fiscal_year_start: organization.fiscal_year_start,
	fiscal_month_end: organization.fiscal_month_end,
	fiscal_year_end: organization.fiscal_year_end,
	is_owner: organization.user_id === userId,
})
