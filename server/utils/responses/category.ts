import type { Category } from '../../database/schema'
import { encodeId } from '../hashid'

// What the client gets: obfuscated id, without the owner and the soft delete marker
export const toCategoryResponse = ({ id, userId, deletedAt, ...category }: Category) => ({
	id: encodeId(id),
	...category,
})
