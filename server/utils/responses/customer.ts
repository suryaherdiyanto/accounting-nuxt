import type { Customer } from '../../database/schema'
import { encodeId } from '../hashid'

// What the client gets: obfuscated id, without the organization and the soft delete marker
export const toCustomerResponse = ({ id, organizationId, deleted_at, ...customer }: Customer) => ({
	id: encodeId(id),
	...customer,
})
