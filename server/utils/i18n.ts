import type { H3Event } from 'h3'
import en from '../../i18n/locales/en.json'
import id from '../../i18n/locales/id.json'

const locales = { id, en }
export type Locale = keyof typeof locales

// A key of the locale files, with the values of its `{placeholders}` if it has any
export type Message = string | { key: string, params: Record<string, string | number> }

export const messageKey = (message: Message) => typeof message === 'string' ? message : message.key

// The browser sends its language along, see `app/plugins/language.client.ts`
export const getLocale = (event: H3Event): Locale => {
	const locale = getRequestHeader(event, 'x-locale')
	return locale && Object.hasOwn(locales, locale) ? locale as Locale : 'id'
}

export const translate = (locale: Locale, message: Message): string => {
	const key = messageKey(message)
	const text = key.split('.').reduce<any>((node, part) => node?.[part], locales[locale])
	if (typeof text !== 'string') return key

	const params = typeof message === 'string' ? {} : message.params
	return text.replace(/\{(\w+)\}/g, (placeholder, name) => String(params[name] ?? placeholder))
}
