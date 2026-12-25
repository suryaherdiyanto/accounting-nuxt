import { describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { nextTick, reactive } from 'vue'
import CategoryForm from '~/components/forms/CategoryForm.vue'

const mount = async (data = { name: '', slug: '', description: '' }) => {
	const model = reactive(data)
	const wrapper = await mountSuspended(CategoryForm, { props: { id: 'form', modelValue: model } })
	const [name, slug] = wrapper.findAll('input[type="text"]')

	return { model, name: name!, slug: slug!, checkbox: wrapper.find('input[type="checkbox"]') }
}

describe('CategoryForm slug', () => {
	it('follows the name while typing', async () => {
		const { model, name, slug } = await mount()

		await name.setValue('Alat ')
		expect(model.slug).toBe('alat')
		await name.setValue('Alat Tulis & Kantor')
		expect((slug.element as HTMLInputElement).value).toBe('alat-tulis-kantor')
		expect(slug.attributes('readonly')).toBeDefined()
	})

	it('can be customised with the checkbox, and reset by unchecking it', async () => {
		const { model, name, slug, checkbox } = await mount()
		await name.setValue('Alat Tulis')

		await checkbox.setValue(true)
		expect(slug.attributes('readonly')).toBeUndefined()
		await slug.setValue('ATK Kantor')
		expect(model.slug).toBe('atk-kantor')

		await name.setValue('Alat Kantor')
		expect(model.slug).toBe('atk-kantor')

		await checkbox.setValue(false)
		await nextTick()
		expect(model.slug).toBe('alat-kantor')
	})

	it('starts checked when the saved slug differs from the name', async () => {
		const { model, name, checkbox } = await mount({ name: 'Minuman', slug: 'mnm', description: '' })

		expect((checkbox.element as HTMLInputElement).checked).toBe(true)
		await name.setValue('Minuman Dingin')
		expect(model.slug).toBe('mnm')
	})
})
