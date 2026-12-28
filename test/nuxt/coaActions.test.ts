import { beforeEach, describe, it, expect, vi } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import CoaPage from '~/pages/app/[id]/coa/index.vue'

const listed = {
	id: 'aBcDeFgHiJ', code: '1000', name: 'Nama di daftar', account_type: 'Assets', balance: 0,
	created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z',
}

let detailRequests = 0
let deleteToken: string | null | undefined
registerEndpoint('/api/organizations/orgAbc1234/coa', () => ({ items: [listed], total: 1, totalPages: 1 }))
registerEndpoint(`/api/organizations/orgAbc1234/coa/${listed.id}`, (event) => {
	// h3 v1 and v2 keep the method and headers in different places
	const request = (event as any).req?.headers?.get ? (event as any).req : event
	if (request.method === 'DELETE') {
		deleteToken = request.headers.get('csrf-token')
		return { ok: true }
	}

	detailRequests++
	return { ...listed, name: 'Nama terbaru' }
})

beforeEach(() => { useState('organization').value = { id: 'orgAbc1234', name: 'Toko' } })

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

	it('sends the CSRF token when deleting', async () => {
		const meta = Object.assign(document.createElement('meta'), { name: 'csrf-token', content: 'token-123' })
		document.head.append(meta)
		// The mocked fetch drops headers of happy-dom's `Headers` class, which `$csrfFetch` would use here
		vi.stubGlobal('Headers', new Request('http://localhost').headers.constructor)
		const wrapper = await mountSuspended(CoaPage, { route: '/login' })

		await wrapper.find('button[aria-label="Hapus"]').trigger('click')
		const confirm = await vi.waitFor(() => {
			const button = [...document.body.querySelectorAll('[role="dialog"] button')].find(item => item.textContent?.trim() === 'Hapus')
			expect(button).toBeDefined()
			return button as HTMLButtonElement
		})
		confirm.click()

		await vi.waitFor(() => expect(deleteToken).toBe('token-123'))

		vi.unstubAllGlobals()
		meta.remove()
		wrapper.unmount()
	})
})
