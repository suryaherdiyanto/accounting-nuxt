import type { Category } from '../../database/schema'
import { encodeId } from '../hashid'

// What the client gets: obfuscated id, without the owner
export const toCategoryResponse = ({ id, userId, ...category }: Category) => ({
	id: encodeId(id),
	...category,
})
