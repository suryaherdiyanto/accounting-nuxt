import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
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
