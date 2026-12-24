import { describe, it, expect, vi, afterEach } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import AppTable from '~/components/AppTable.vue'

const columns = [
	{ key: 'code', label: 'Kode', sortable: true },
	{ key: 'name', label: 'Nama' },
]
const rows = [
	{ id: 1, code: '1-100', name: 'Kas' },
	{ id: 2, code: '1-200', name: 'Bank' },
]

afterEach(() => vi.useRealTimers())

describe('AppTable', () => {
	it('renders headers and rows', async () => {
		const wrapper = await mountSuspended(AppTable, { props: { columns, rows } })
		expect(wrapper.findAll('thead th').map(th => th.text())).toEqual(['Kode', 'Nama'])
		expect(wrapper.findAll('tbody tr')).toHaveLength(2)
		expect(wrapper.text()).toContain('Bank')
	})

	it('shows empty text when there are no rows', async () => {
		const wrapper = await mountSuspended(AppTable, { props: { columns, rows: [] } })
		expect(wrapper.text()).toContain('Tidak ada data')
	})

	it('emits order only for sortable columns, cycling asc -> desc -> null', async () => {
		const wrapper = await mountSuspended(AppTable, { props: { columns, rows } })
		const buttons = wrapper.findAll('thead button')
		expect(buttons).toHaveLength(1) // "Nama" is not sortable

		await buttons[0]!.trigger('click')
		await buttons[0]!.trigger('click')
		await buttons[0]!.trigger('click')
		expect(wrapper.emitted('order')).toEqual([
			[{ column: 'code', direction: 'asc' }],
			[{ column: 'code', direction: 'desc' }],
			[null],
		])
	})

	it('debounces search by 300ms', async () => {
		const wrapper = await mountSuspended(AppTable, { props: { columns, rows } })
		vi.useFakeTimers()
		const input = wrapper.find('input[type="search"]')
		await input.setValue('ka')
		await input.setValue('kas')
		vi.advanceTimersByTime(299)
		expect(wrapper.emitted('search')).toBeUndefined()
		vi.advanceTimersByTime(1)
		expect(wrapper.emitted('search')).toEqual([['kas']])
	})

	it('prefills the search and follows outside changes without emitting them back', async () => {
		const wrapper = await mountSuspended(AppTable, { props: { columns, rows, search: 'kas' } })
		vi.useFakeTimers()
		const input = wrapper.find<HTMLInputElement>('input[type="search"]')
		expect(input.element.value).toBe('kas')

		await wrapper.setProps({ search: 'bank' })
		expect(input.element.value).toBe('bank')
		vi.advanceTimersByTime(300)
		expect(wrapper.emitted('search')).toBeUndefined()

		await input.setValue('')
		vi.advanceTimersByTime(300)
		expect(wrapper.emitted('search')).toEqual([['']])
	})

	it('returns selected row data', async () => {
		const wrapper = await mountSuspended(AppTable, { props: { columns, rows, selectable: true } })
		const boxes = wrapper.findAll('tbody input[type="checkbox"]')
		await boxes[1]!.setValue(true)
		expect(wrapper.emitted('update:selected')!.at(-1)).toEqual([[rows[1]]])

		await wrapper.find('thead input[type="checkbox"]').setValue(true)
		expect(wrapper.emitted('update:selected')!.at(-1)).toEqual([rows])
	})
})
