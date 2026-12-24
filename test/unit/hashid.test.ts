import { beforeAll, describe, expect, it, vi } from 'vitest'
import { decodeId, encodeId } from '../../server/utils/hashid'

beforeAll(() => { vi.stubEnv('HASHID_SALT', 'test-salt') })

describe('hashid', () => {
	it('obfuscates an id and decodes it back', () => {
		const hash = encodeId(1)

		expect(hash).not.toBe('1')
		expect(hash.length).toBeGreaterThanOrEqual(10)
		expect(decodeId(hash)).toBe(1)
	})

	it.each(['1', '', 'abc', '!!!', '../x', undefined, null, 1])('rejects %j', (value) => {
		expect(decodeId(value)).toBeNull()
	})
})
