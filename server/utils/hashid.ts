import Hashids from 'hashids'

// Ids leave the server obfuscated, everything below the API handlers works with the real id.
// This only hides ids, access control still comes from scoping queries by user.
let hashids: Hashids | undefined

const getHashids = () => {
	if (!hashids) {
		// Without a salt the ids can be decoded by anyone
		if (!process.env.HASHID_SALT) throw new Error('HASHID_SALT belum diatur')
		hashids = new Hashids(process.env.HASHID_SALT, 10)
	}

	return hashids
}

export const encodeId = (id: number): string => getHashids().encode(id)

// null when the value isn't an id made by `encodeId`
export const decodeId = (value: unknown): number | null => {
	if (typeof value !== 'string') return null

	const decoder = getHashids()
	try {
		const [id, ...rest] = decoder.decode(value)
		return rest.length === 0 && Number.isSafeInteger(id) ? Number(id) : null
	} catch {
		// thrown for characters outside the alphabet
		return null
	}
}
