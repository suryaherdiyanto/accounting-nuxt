import { describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { reactive } from 'vue'
import VendorForm from '~/components/forms/VendorForm.vue'

const mount = async (data = { name: '', phone: '', email: '', address: '' }, errors?: Record<string, string>) => {
	const model = reactive(data)
	const wrapper = await mountSuspended(VendorForm, { props: { id: 'form', modelValue: model, errors } })

	return { model, wrapper }
}

describe('VendorForm', () => {
	it('fills the model from the inputs', async () => {
		const { model, wrapper } = await mount()

		await wrapper.find('input[type="text"]').setValue('PT Sumber Makmur')
		await wrapper.find('input[type="tel"]').setValue('0211234567')
		await wrapper.find('input[type="email"]').setValue('info@makmur.test')
		await wrapper.find('textarea').setValue('Jl. Merdeka 1')

		expect(model).toEqual({ name: 'PT Sumber Makmur', phone: '+62211234567', email: 'info@makmur.test', address: 'Jl. Merdeka 1' })
	})

	it('starts with the saved values', async () => {
		const { wrapper } = await mount({ name: 'Cahaya', phone: '021', email: 'a@b.test', address: 'Bandung' })

		const values = wrapper.findAll('input, textarea').map(field => (field.element as HTMLInputElement).value)
		expect(values).toEqual(['Cahaya', '21', 'a@b.test', 'Bandung'])
	})

	it('only requires the name and phone', async () => {
		const { wrapper } = await mount()

		expect(wrapper.findAll('input, textarea').map(field => field.attributes('required') !== undefined)).toEqual([true, true, false, false])
	})

	it('shows the error of each field', async () => {
		const { wrapper } = await mount(undefined, { name: 'Nama salah', address: 'Alamat salah' })

		expect(wrapper.text()).toContain('Nama salah')
		expect(wrapper.text()).toContain('Alamat salah')
		expect(wrapper.findAll('[aria-invalid="true"]')).toHaveLength(2)
	})

	it('emits submit', async () => {
		const { wrapper } = await mount()

		await wrapper.find('form').trigger('submit')
		expect(wrapper.emitted('submit')).toHaveLength(1)
	})
})
