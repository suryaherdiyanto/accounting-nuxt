import { describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { reactive } from 'vue'
import CustomerForm from '~/components/forms/CustomerForm.vue'

const mount = async (data = { name: '', phone: '', email: '', address: '' }, errors?: Record<string, string>) => {
	const model = reactive(data)
	const wrapper = await mountSuspended(CustomerForm, { props: { id: 'form', modelValue: model, errors } })

	return { model, wrapper, fields: ['input[type="text"]', 'input[type="tel"]', 'input[type="email"]', 'textarea'].map(selector => wrapper.find(selector)) }
}

describe('CustomerForm', () => {
	it('fills in the model', async () => {
		const { model, fields } = await mount()
		const values = ['Budi', '0812', 'budi@toko.test', 'Jakarta']

		for (const [index, field] of fields.entries()) await field.setValue(values[index])

		expect(model).toEqual({ name: 'Budi', phone: '+62812', email: 'budi@toko.test', address: 'Jakarta' })
	})

	it('shows the saved values, and only requires the name and phone', async () => {
		const { fields } = await mount({ name: 'Budi', phone: '0812', email: 'budi@toko.test', address: 'Jakarta' })

		expect(fields.map(field => (field.element as HTMLInputElement).value)).toEqual(['Budi', '812', 'budi@toko.test', 'Jakarta'])
		expect(fields.map(field => field.attributes('required') !== undefined)).toEqual([true, true, false, false])
	})

	it('shows the errors under their field', async () => {
		const { wrapper, fields } = await mount(undefined, { phone: 'Nomor telepon wajib diisi' })

		expect(fields.map(field => field.attributes('aria-invalid'))).toEqual(['false', 'true', 'false', 'false'])
		expect(wrapper.findAll('p.text-danger').map(error => error.text())).toEqual(['Nomor telepon wajib diisi'])
	})

	it('emits submit', async () => {
		const { wrapper } = await mount()

		await wrapper.find('form').trigger('submit')
		expect(wrapper.emitted('submit')).toHaveLength(1)
	})
})
