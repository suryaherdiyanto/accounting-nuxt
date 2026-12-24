import { describe, it, expect, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import App from '~/app.vue'

describe('page loading bar', () => {
	it('shows on a page change but not on a query change', async () => {
		await mountSuspended(App, { route: '/login' })
		const router = useRouter()
		const { isLoading } = useLoadingIndicator()
		// Let the bar of the initial navigation disappear
		await vi.waitFor(() => expect(isLoading.value).toBe(false), 2000)

		await router.push('/login?page=2')
		expect(isLoading.value).toBe(false)

		// A different path
		await router.push('/')
		expect(isLoading.value).toBe(true)
	})
})
