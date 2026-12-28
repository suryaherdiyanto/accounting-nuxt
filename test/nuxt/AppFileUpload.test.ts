import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import AppFileUpload from '~/components/forms/AppFileUpload.vue'

const file = (name: string, type = 'application/pdf', size = 10) =>
	new File(['x'.repeat(size)], name, { type, lastModified: 1 })

// The parent side of v-model
async function mount(props: Record<string, unknown> = {}) {
	const wrapper = await mountSuspended(AppFileUpload, {
		props: {
			modelValue: [] as File[],
			'onUpdate:modelValue': (value: File[]) => wrapper.setProps({ modelValue: value }),
			...props,
		},
	})
	const drop = (...files: File[]) => wrapper.find('[data-dropzone]').trigger('drop', { dataTransfer: { files } })
	const names = () => (wrapper.props('modelValue') as File[]).map(item => item.name)

	return { wrapper, drop, names }
}

// The environment's File isn't a Blob to the real implementation
beforeEach(() => {
	useState('organization').value = { id: 'orgAbc1234', name: 'Toko' }
	vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:thumbnail')
	vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

describe('AppFileUpload', () => {
	it('shows the label, required mark and error message', async () => {
		const { wrapper } = await mount({ label: 'Lampiran', isRequired: true, errorMessage: 'Lampiran wajib diisi' })

		expect(wrapper.find('label').text()).toBe('Lampiran *')
		expect(wrapper.text()).toContain('Lampiran wajib diisi')
		expect(wrapper.find('[data-dropzone] button').classes()).toContain('border-danger')
	})

	it('replaces the file when not multiple, and removes it', async () => {
		const { wrapper, drop, names } = await mount()

		await drop(file('a.pdf'))
		await drop(file('b.pdf'))
		expect(names()).toEqual(['b.pdf'])
		expect(wrapper.find('li').text()).toContain('10 B')

		await wrapper.find('button[aria-label="Hapus b.pdf"]').trigger('click')
		expect(names()).toEqual([])
		expect(wrapper.find('li').exists()).toBe(false)
	})

	it('appends files when multiple, skipping duplicates and those over maxFiles', async () => {
		const { wrapper, drop, names } = await mount({ multiple: true, maxFiles: 2 })

		await drop(file('a.pdf'))
		await drop(file('a.pdf'), file('b.pdf'), file('c.pdf'))

		expect(names()).toEqual(['a.pdf', 'b.pdf'])
		expect(wrapper.text()).toContain('Maksimal 2 berkas')
		expect(wrapper.emitted<[File[]]>('reject')![0]![0].map(item => item.name)).toEqual(['c.pdf'])
	})

	it('rejects a wrong type or size and keeps the current file', async () => {
		const { wrapper, drop, names } = await mount({ accept: 'image/*,.pdf', maxSize: 1024 })

		await drop(file('foto.png', 'image/png'))
		await drop(file('virus.exe', 'application/octet-stream'))
		expect(wrapper.text()).toContain('Tipe berkas virus.exe tidak didukung')

		await drop(file('besar.pdf', 'application/pdf', 2048))
		expect(wrapper.text()).toContain('Ukuran besar.pdf melebihi 1 KB')
		expect(names()).toEqual(['foto.png'])
		expect(wrapper.find('li img').attributes('src')).toBe('blob:thumbnail')

		// The thumbnail is released with its file
		await wrapper.find('button[aria-label="Hapus foto.png"]').trigger('click')
		expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:thumbnail')
	})

	it('ignores drops when disabled', async () => {
		const { drop, names } = await mount({ disabled: true })

		await drop(file('a.pdf'))

		expect(names()).toEqual([])
	})

	describe('with autoUpload', () => {
		// Stands in for the API, the test decides how each request ends
		class FakeXhr {
			static requests: FakeXhr[] = []
			upload: { onprogress?: (event: object) => void } = {}
			onload?: () => void
			onabort?: () => void
			status = 0
			response: unknown
			url = ''
			body?: FormData
			aborted = false

			open(_method: string, url: string) { this.url = url }
			headers: Record<string, string> = {}
			setRequestHeader(name: string, value: string) { this.headers[name] = value }
			send(body: FormData) {
				this.body = body
				FakeXhr.requests.push(this)
			}

			get file() { return this.body!.get('file') as File }

			abort() {
				this.aborted = true
				this.onabort?.()
			}

			async respond(status: number, response: unknown) {
				Object.assign(this, { status, response })
				this.onload?.()
				await flushPromises()
			}
		}

		beforeEach(() => {
			FakeXhr.requests = []
			vi.stubGlobal('XMLHttpRequest', FakeXhr)
		})
		afterEach(() => vi.unstubAllGlobals())

		it('sends the CSRF token of the page', async () => {
			const meta = Object.assign(document.createElement('meta'), { name: 'csrf-token', content: 'token-123' })
			document.head.append(meta)
			const { drop } = await mount({ autoUpload: true })

			await drop(file('a.pdf'))

			expect(FakeXhr.requests[0]!.headers['csrf-token']).toBe('token-123')
			meta.remove()
		})

		it('uploads each added file once and shows its progress', async () => {
			const { wrapper, drop } = await mount({ autoUpload: true, multiple: true })

			await drop(file('nota #1.pdf'))
			await drop(file('b.pdf'))

			expect(FakeXhr.requests.map(request => [request.url, request.file.name])).toEqual([['/api/organizations/orgAbc1234/files', 'nota #1.pdf'], ['/api/organizations/orgAbc1234/files', 'b.pdf']])
			const [first] = FakeXhr.requests

			first!.upload.onprogress!({ lengthComputable: true, loaded: 4, total: 10 })
			await flushPromises()
			expect(wrapper.find('[role="progressbar"]').attributes('aria-valuenow')).toBe('40')

			await first!.respond(201, [{ id: 'abc' }])
			expect(wrapper.find('[role="progressbar"]').attributes('aria-valuenow')).toBe('100')
			expect(wrapper.emitted('uploaded')).toEqual([[(wrapper.props('modelValue') as File[])[0], { id: 'abc' }]])
		})

		it('cancels the upload of a removed or replaced file', async () => {
			const { wrapper, drop, names } = await mount({ autoUpload: true })

			await drop(file('a.pdf'))
			await drop(file('b.pdf'))
			await wrapper.find('button[aria-label="Hapus b.pdf"]').trigger('click')
			await flushPromises()

			expect(FakeXhr.requests.map(request => request.aborted)).toEqual([true, true])
			expect(names()).toEqual([])
			expect(wrapper.emitted('uploadError')).toBeUndefined()
		})

		it('drops a failed file, shows why, and allows retrying', async () => {
			const { wrapper, drop, names } = await mount({ autoUpload: true })

			await drop(file('a.pdf'))
			await FakeXhr.requests[0]!.respond(422, { message: 'Tipe berkas tidak didukung' })

			expect(names()).toEqual([])
			expect(wrapper.text()).toContain('Gagal mengunggah a.pdf: Tipe berkas tidak didukung')
			expect(wrapper.emitted('uploadError')).toHaveLength(1)

			await drop(file('a.pdf'))
			expect(FakeXhr.requests).toHaveLength(2)
		})

		it('applies the API limits by default', async () => {
			const { drop } = await mount({ autoUpload: true })

			await drop(file('virus.exe', 'application/octet-stream'))

			expect(FakeXhr.requests).toHaveLength(0)
		})
	})

	it('shows the progress bar only for files with progress', async () => {
		const uploading = file('a.pdf')
		const { wrapper } = await mount({
			multiple: true,
			modelValue: [uploading, file('b.pdf')],
			progress: new Map([[uploading, 40]]),
		})

		const bars = wrapper.findAll('[role="progressbar"]')
		expect(bars).toHaveLength(1)
		expect(bars[0]!.attributes('aria-valuenow')).toBe('40')
	})
})
