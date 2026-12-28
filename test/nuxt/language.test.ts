import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import App from '~/app.vue'
import TheTopbar from '~/components/TheTopbar.vue'

registerEndpoint('/api/organizations', () => ({ owned: [], joined: [] }))
registerEndpoint('/api/locale', (event) => {
	// h3 v1 and v2 keep the headers in different places
	const request = (event as any).req?.headers?.get ? (event as any).req : event
	return { locale: request.headers.get('x-locale') }
})

const locale = () => useNuxtApp().$i18n.locale.value
const restore = () => useNuxtApp().$restoreLanguage()

beforeEach(() => {
	localStorage.removeItem('locale')
	useState('organization').value = { id: 'orgAbc1234', name: 'Toko' }
})
afterEach(() => useNuxtApp().$i18n.setLocale('id'))

describe('language', () => {
	it('starts in Indonesian', async () => {
		const wrapper = await mountSuspended(TheTopbar, { route: '/login' })

		expect(locale()).toBe('id')
		expect(wrapper.text()).toContain('Notifikasi')
		wrapper.unmount()
	})

	it('switches from the settings menu, and remembers it', async () => {
		const app = await mountSuspended(App, { route: '/login' })
		const wrapper = await mountSuspended(TheTopbar, { route: '/login' })
		const items = wrapper.findAll('[role="menuitemradio"]')
		expect(items.map(item => item.text())).toEqual(['Indonesia', 'English'])
		expect(items.map(item => item.attributes('aria-checked'))).toEqual(['true', 'false'])

		await items[1]!.trigger('click')

		await vi.waitFor(() => expect(wrapper.text()).toContain('Notifications'))
		expect(items.map(item => item.attributes('aria-checked'))).toEqual(['false', 'true'])
		expect(app.text()).toContain('Welcome Back!')
		expect(localStorage.getItem('locale')).toBe('en')
		await vi.waitFor(() => expect(document.documentElement.lang).toBe('en'))
		wrapper.unmount()
		app.unmount()
	})

	it('restores the saved language', async () => {
		localStorage.setItem('locale', 'en')
		await restore()

		expect(locale()).toBe('en')
	})

	it('ignores a saved language that does not exist', async () => {
		localStorage.setItem('locale', 'xx')
		await restore()

		expect(locale()).toBe('id')
	})

	it('is sent along with the requests to the API', async () => {
		// `$fetch` calls this one in the browser, but is mocked separately here.
		// The mock drops headers of happy-dom's `Headers` class
		vi.stubGlobal('Headers', new Request('http://localhost').headers.constructor)
		const sentLocale = async () => (await (await globalThis.fetch('/api/locale')).json()).locale

		expect(await sentLocale()).toBe('id')
		await useNuxtApp().$i18n.setLocale('en')
		expect(await sentLocale()).toBe('en')
		vi.unstubAllGlobals()
	})
})
