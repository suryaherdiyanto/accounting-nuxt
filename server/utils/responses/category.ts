import type { Category } from '../../database/schema'
import { encodeId } from '../hashid'

// What the client gets: obfuscated id, without the organization and the soft delete marker
export const toCategoryResponse = ({ id, organizationId, deletedAt, ...category }: Category) => ({
	id: encodeId(id),
	...category,
})
