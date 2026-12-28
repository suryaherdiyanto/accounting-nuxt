import { describe, expect, it } from 'vitest'
import en from '../../i18n/locales/en.json'
import id from '../../i18n/locales/id.json'
import { translate } from '../../server/utils/i18n'

const flatten = (node: object, prefix = ''): Record<string, string> =>
	Object.assign({}, ...Object.entries(node).map(([key, value]) =>
		typeof value === 'string' ? { [prefix + key]: value } : flatten(value, `${prefix}${key}.`)))
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort()

const [idTexts, enTexts] = [flatten(id), flatten(en)]

describe('locale files', () => {
	it('have the same keys', () => {
		expect(Object.keys(enTexts).sort()).toEqual(Object.keys(idTexts).sort())
	})

	it('have the same placeholders, and no empty texts', () => {
		for (const [key, text] of Object.entries(idTexts)) {
			expect(placeholders(enTexts[key]!), key).toEqual(placeholders(text))
			expect(text.trim() && enTexts[key]!.trim(), key).not.toBe('')
		}
	})
})

describe('translate', () => {
	it('fills in the placeholders', () => {
		const message = { key: 'errors.category.slug.max', params: { max: 50 } }

		expect(translate('id', message)).toBe('Slug maksimal 50 karakter')
		expect(translate('en', message)).toBe('Slug can be at most 50 characters')
	})

	it('returns an unknown key as it is', () => {
		expect(translate('en', 'errors.nope')).toBe('errors.nope')
		expect(translate('en', 'errors')).toBe('errors')
	})
})
