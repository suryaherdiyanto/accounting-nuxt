import { describe, it, expect, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { useListQuery } from '~/composables/useListQuery'

async function setup(route: string) {
	let list!: ReturnType<typeof useListQuery>
	await mountSuspended({
		setup() {
			list = useListQuery()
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

		expect(list.listQuery.search).toBe('kas')
		expect(list.listQuery.sort).toEqual({ column: 'balance', direction: 'desc' })
		expect(list.listQuery.page).toBe(2)
	})

	it('falls back to the defaults on invalid values', async () => {
		const list = await setup('/login?sort=name&page=abc')

		expect(list.listQuery.search).toBe('')
		expect(list.listQuery.sort).toBeNull()
		expect(list.listQuery.page).toBe(1)
	})

	it('writes changes to the URL and goes back to page 1 on search and order', async () => {
		const list = await setup('/login?page=3')

		list.setSearch('kas')
		await expectQuery({ search: 'kas' })
		expect(list.listQuery.page).toBe(1)

		list.listQuery.page = 2
		await expectQuery({ search: 'kas', page: '2' })
		list.setOrder({ column: 'balance', direction: 'asc' })
		await expectQuery({ search: 'kas', sort: 'balance', order: 'asc' })
		expect(list.listQuery.page).toBe(1)
	})

	it('keeps the filters in the URL and goes back to page 1 when they change', async () => {
		let list!: ReturnType<typeof useListQuery>
		await mountSuspended({
			setup() {
				list = useListQuery(['category'])
				return () => null
			},
		}, { route: '/login?category=abc&page=3' })

		expect(list.listQuery.filter).toEqual({ category: 'abc' })

		list.setFilter('category', 'xyz')
		await expectQuery({ category: 'xyz' })
		expect(list.listQuery.page).toBe(1)

		list.setFilter('category', '')
		await expectQuery({})
	})
})
