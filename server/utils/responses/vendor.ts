import type { Vendor } from '../../database/schema'
import { encodeId } from '../hashid'

// What the client gets: obfuscated id, without the organization and the soft delete marker
export const toVendorResponse = ({ id, organizationId, deleted_at, ...vendor }: Vendor) => ({
	id: encodeId(id),
	...vendor,
})
