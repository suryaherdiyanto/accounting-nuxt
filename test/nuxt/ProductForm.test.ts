import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { createError as createH3Error } from 'h3'
import { reactive } from 'vue'
import ProductForm from '~/components/forms/ProductForm.vue'
import type { ProductFormData } from '~/types/product'

// Stands in for the files API, the test decides how each request ends
class FakeXhr {
	static requests: FakeXhr[] = []
	upload = {}
	onload?: () => void
	onabort?: () => void
	status = 0
	response: unknown

	open() {}
	setRequestHeader() {}
	send() { FakeXhr.requests.push(this) }
	abort() { this.onabort?.() }

	async respond(status: number, response: unknown) {
		Object.assign(this, { status, response })
		this.onload?.()
		await flushPromises()
	}
}

// Stands in for the categories API
const categories = [{ id: 'cat1', name: 'Minuman' }, { id: 'cat2', name: 'Makanan' }]
let searches: (string | undefined)[] = []
let createError: Record<string, string> | null = null

registerEndpoint('/api/organizations/orgAbc1234/categories', {
	method: 'GET',
	handler: (event) => {
		const search = new URL(event.node.req.url!, 'http://localhost').searchParams.get('search') ?? undefined
		searches.push(search)
		return { items: categories.filter(category => category.name.toLowerCase().includes((search ?? '').toLowerCase())) }
	},
})
registerEndpoint('/api/organizations/orgAbc1234/categories', {
	method: 'POST',
	handler: () => {
		if (createError) throw createApiError(createError)
		return { id: 'cat3', name: 'Camilan' }
	},
})

const mount = async (data: Partial<ProductFormData> = {}) => {
	const model = reactive<ProductFormData>({ name: 'Kopi', productType: '', costPrice: null, sellingPrice: null, includeTax: false, description: '', file: null, categories: [], ...data })
	const wrapper = await mountSuspended(ProductForm, { props: { id: 'form', modelValue: model } })
	const drop = async (name: string, type = 'image/png') => {
		await wrapper.find('[data-dropzone]').trigger('drop', { dataTransfer: { files: [new File(['x'], name, { type, lastModified: 1 })] } })
		await flushPromises()
	}
	const remove = async (name: string) => {
		await wrapper.find(`button[aria-label="Hapus ${name}"]`).trigger('click')
		await flushPromises()
	}
	// The last value sent to the page
	const uploading = () => (wrapper.emitted('update:uploading') ?? []).at(-1)?.[0] ?? false

	return { model, wrapper, drop, remove, uploading, prices: wrapper.findAll('input[inputmode="numeric"]') }
}
const createApiError = (errors: Record<string, string>) => createH3Error({ statusCode: 422, data: { errors } })
const valueOf = (input: { element: Element }) => (input.element as HTMLInputElement).value

beforeEach(() => {
	useState('organization').value = { id: 'orgAbc1234', name: 'Toko' }
	FakeXhr.requests = []
	searches = []
	createError = null
	vi.stubGlobal('XMLHttpRequest', FakeXhr)
	vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:thumbnail')
	vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
})
afterEach(() => {
	vi.unstubAllGlobals()
	vi.restoreAllMocks()
})

describe('ProductForm', () => {
	it('has translated product types and shows the errors of the API', async () => {
		const { model, wrapper } = await mount()
		await wrapper.setProps({ errors: { name: 'Nama produk wajib diisi', file_id: 'Berkas harus berupa gambar' } })

		expect(wrapper.findAll('option').map(option => option.text())).toEqual(['Pilih tipe produk', 'Fisik', 'Digital', 'Jasa'])
		expect(wrapper.text()).toContain('Nama produk wajib diisi')
		expect(wrapper.text()).toContain('Berkas harus berupa gambar')
		await wrapper.find('select').setValue('service')
		expect(model.productType).toBe('service')
	})

	it('only asks the cost price of a physical product', async () => {
		const { model, wrapper } = await mount({ costPrice: 5000 })

		for (const type of ['digital', 'service']) {
			await wrapper.find('select').setValue(type)
			expect(wrapper.text()).not.toContain('Harga Modal')
			expect(wrapper.findAll('input[inputmode="numeric"]')).toHaveLength(1)
		}

		await wrapper.find('select').setValue('physical')
		expect(wrapper.text()).toContain('Harga Modal')
		expect(wrapper.findAll('input[inputmode="numeric"]').map(valueOf)).toEqual(['5.000', ''])
		expect(model).toMatchObject({ costPrice: 5000 })
	})

	describe('categories', () => {
		const open = async (data: Partial<ProductFormData> = {}) => {
			const form = await mount(data)
			const input = form.wrapper.find('input[role="combobox"]')
			const options = () => form.wrapper.findAll('[role="option"]')
			await input.trigger('focus')
			await vi.waitFor(() => expect(options().length).toBeGreaterThan(0))

			return { ...form, input, options }
		}

		it('are searched on the server and can be picked', async () => {
			const { model, input, options } = await open()

			await input.setValue('maka')
			await vi.waitFor(() => expect(searches).toContain('maka'))
			await flushPromises()
			expect(options().map(option => option.text())).toEqual(['Makanan', 'Tambah "maka"'])

			await options()[0]!.trigger('click')
			expect(model.categories).toEqual([{ id: 'cat2', name: 'Makanan' }])
		})

		it('can be created, and the product can not be saved meanwhile', async () => {
			const { model, wrapper, input, options, uploading } = await open({ categories: [categories[0]!] })

			await input.setValue('Camilan')
			await vi.waitFor(() => expect(options().map(option => option.text())).toEqual(['Tambah "Camilan"']))
			await options()[0]!.trigger('click')
			expect(uploading()).toBe(true)
			await wrapper.find('form').trigger('submit')
			expect(wrapper.emitted('submit')).toBeUndefined()

			await vi.waitFor(() => expect(uploading()).toBe(false))
			expect(model.categories).toEqual([{ id: 'cat1', name: 'Minuman' }, { id: 'cat3', name: 'Camilan' }])
		})

		it('show why one could not be created', async () => {
			createError = { slug: 'Slug sudah digunakan' }
			const { model, wrapper, input, options } = await open()

			await input.setValue('Camilan')
			await vi.waitFor(() => expect(options().map(option => option.text())).toEqual(['Tambah "Camilan"']))
			await options()[0]!.trigger('click')

			await vi.waitFor(() => expect(wrapper.text()).toContain('Slug sudah digunakan'))
			expect(model.categories).toEqual([])
		})
	})

	describe('prices', () => {
		it('are integers', async () => {
			const { model, prices } = await mount()

			await prices[0]!.setValue('15000')
			expect(valueOf(prices[0]!)).toBe('15.000')
			expect(model.costPrice).toBe(15000)
		})

		it('keep the decimals of a saved price until it is edited', async () => {
			const { model, prices } = await mount({ costPrice: 1019.99, sellingPrice: 2500.5 })

			expect(prices.map(valueOf)).toEqual(['1.019,99', '2.500,5'])
			expect(model).toMatchObject({ costPrice: 1019.99, sellingPrice: 2500.5 })

			// A digit added at the end, not 101999x
			await prices[0]!.setValue('1.019,995')
			expect(model.costPrice).toBe(1019)
			expect(valueOf(prices[0]!)).toBe('1.019')
			// Only the separator deleted
			await prices[1]!.setValue('2.5005')
			expect(model.sellingPrice).toBe(2500)
		})

		it('can replace a price with decimals', async () => {
			const { model, prices } = await mount({ costPrice: 19.99 })

			await prices[0]!.setValue('30000')
			expect(model.costPrice).toBe(30000)
		})
	})

	describe('image', () => {
		it('can not be saved while it is uploading', async () => {
			const { model, wrapper, drop, uploading } = await mount()

			await drop('foto.png')
			expect(uploading()).toBe(true)
			await wrapper.find('form').trigger('submit')
			expect(wrapper.emitted('submit')).toBeUndefined()

			await FakeXhr.requests[0]!.respond(201, [{ id: 'file1', filename: 'foto.png', extension: 'png', size: 1 }])
			expect(uploading()).toBe(false)
			expect(model.file).toEqual({ id: 'file1', filename: 'foto.png' })
			await wrapper.find('form').trigger('submit')
			expect(wrapper.emitted('submit')).toHaveLength(1)
		})

		it('is removed after uploading', async () => {
			const { model, drop, remove } = await mount()
			await drop('foto.png')
			await FakeXhr.requests[0]!.respond(201, [{ id: 'file1', filename: 'foto.png' }])

			await remove('foto.png')
			expect(model.file).toBeNull()
		})

		it('shows the name of the saved one, which can be removed', async () => {
			const { model, wrapper, remove } = await mount({ file: { id: 'old', filename: 'lama.png' } })

			expect(wrapper.text()).toContain('lama.png')
			await remove('lama.png')
			expect(model.file).toBeNull()
			expect(wrapper.text()).not.toContain('lama.png')
		})

		it('keeps the saved one when its replacement fails or is cancelled', async () => {
			const { model, wrapper, drop, remove, uploading } = await mount({ file: { id: 'old', filename: 'lama.png' } })

			await drop('baru.png')
			expect(wrapper.text()).not.toContain('lama.png')
			await FakeXhr.requests[0]!.respond(500, null)
			await drop('baru.png')
			await remove('baru.png')

			expect(uploading()).toBe(false)
			expect(model.file).toEqual({ id: 'old', filename: 'lama.png' })
			expect(wrapper.text()).toContain('lama.png')
		})

		it('only accepts images', async () => {
			const { wrapper, drop } = await mount()

			await drop('nota.pdf', 'application/pdf')
			expect(FakeXhr.requests).toHaveLength(0)
			expect(wrapper.text()).toContain('Tipe berkas nota.pdf tidak didukung')
		})
	})
})
