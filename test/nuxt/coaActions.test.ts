import { describe, it, expect, vi } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import CoaPage from '~/pages/app/coa/index.vue'

const listed = {
	id: 'aBcDeFgHiJ', code: '1000', name: 'Nama di daftar', account_type: 'Assets', balance: 0,
	created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z',
}

let detailRequests = 0
registerEndpoint('/api/coa', () => ({ items: [listed], total: 1, totalPages: 1 }))
registerEndpoint(`/api/coa/${listed.id}`, () => {
	detailRequests++
	return { ...listed, name: 'Nama terbaru' }
})

describe('COA row actions', () => {
	it.each(['Lihat', 'Ubah', 'Hapus'])('%s fetches the record before showing the modal', async (label) => {
		const wrapper = await mountSuspended(CoaPage, { route: '/login' })
		const before = detailRequests
		expect(document.body.querySelector('[role="dialog"]')).toBeNull()

		await wrapper.find(`button[aria-label="${label}"]`).trigger('click')

		await vi.waitFor(() => {
			const dialog = document.body.querySelector('[role="dialog"]')!
			const values = [...dialog.querySelectorAll('input')].map(input => input.value)
			expect(dialog.textContent + values.join()).toContain('Nama terbaru')
		})
		expect(detailRequests).toBe(before + 1)

		wrapper.unmount()
	})
})
