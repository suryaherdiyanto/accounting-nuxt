import { describe, it, expect, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { useListQuery } from '~/composables/useListQuery'

async function setup(route: string) {
	let list!: ReturnType<typeof useListQuery>
	await mountSuspended({
		setup() {
			list = useListQuery(['balance'])
			return () => null
		},
	}, { route })

	return list
}

// Navigation is async, wait until the URL has the expected query
const expectQuery = (query: Record<string, string>) =>
	vi.waitFor(() => expect(useRouter().currentRoute.value.query).toEqual(query))

describe('useListQuery', () => {
	it('reads the state from the URL', async () => {
		const list = await setup('/login?search=kas&sort=balance&order=desc&page=2')

		expect(list.search.value).toBe('kas')
		expect(list.order.value).toEqual({ column: 'balance', direction: 'desc' })
		expect(list.page.value).toBe(2)
	})

	it('falls back to the defaults on invalid values', async () => {
		const list = await setup('/login?sort=name&page=abc')

		expect(list.search.value).toBe('')
		expect(list.order.value).toBeNull()
		expect(list.page.value).toBe(1)
	})

	it('writes changes to the URL and goes back to page 1 on search and order', async () => {
		const list = await setup('/login?page=3')

		list.setSearch('kas')
		await expectQuery({ search: 'kas' })

		list.page.value = 2
		await expectQuery({ search: 'kas', page: '2' })
		list.setOrder({ column: 'balance', direction: 'asc' })
		await expectQuery({ search: 'kas', sort: 'balance', order: 'asc' })
	})

	it('moves a page past the end back to the last page', async () => {
		const list = await setup('/login?page=999')

		list.clampPage(2)
		await expectQuery({ page: '2' })
	})
})
