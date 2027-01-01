import { afterEach, beforeEach, describe, it, expect, beforeAll } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import AppPhoneInput from '~/components/forms/AppPhoneInput.vue'

registerEndpoint('/api/countries/dial-codes', () => [
	{ dialCode: '+62', name: 'Indonesia' },
	{ dialCode: '+39', name: 'Italy' },
	{ dialCode: '+60', name: 'Malaysia' },
])

let wrapper: Awaited<ReturnType<typeof mountSuspended>>
const mount = async (modelValue = '') => {
	wrapper = await mountSuspended(AppPhoneInput, { props: { modelValue }, attachTo: document.body })
	await flushPromises()
	const input = wrapper.find('input')
	const element = input.element as HTMLInputElement
	return {
		input,
		element,
		select: wrapper.find('select'),
		value: () => element.value,
		code: () => (wrapper.find('select').element as HTMLSelectElement).value,
		model: () => wrapper.emitted('update:modelValue')?.at(-1)?.[0],
	}
}
afterEach(() => wrapper.unmount())

describe('AppPhoneInput', () => {
	beforeAll(() => clearNuxtData('dial-codes'))

	it('lists the dial codes with the default one selected', async () => {
		const { code } = await mount()

		expect(code()).toBe('+62')
		expect(wrapper.findAll('option').map(option => option.text())).toEqual(['Indonesia (+62)', 'Italy (+39)', 'Malaysia (+60)'])
	})

	it('replaces the leading zero with the dial code', async () => {
		const { input, value, model } = await mount()

		await input.setValue('08127773000')
		expect(value()).toBe('8127773000')
		expect(model()).toBe('+628127773000')
	})

	it('removes a zero that is typed first', async () => {
		const { input, value, model } = await mount()

		await input.setValue('0')
		expect(value()).toBe('')
		expect(model()).toBeUndefined()
		await input.setValue('8')
		expect(model()).toBe('+628')
	})

	it('keeps only the digits, also after the component renders again', async () => {
		const { input, value, model } = await mount()

		await input.setValue('812-777 (30)')
		await wrapper.setProps({ errorMessage: 'Salah' })
		expect(value()).toBe('81277730')
		expect(model()).toBe('+6281277730')
		await input.setValue('81277730abc')
		await wrapper.setProps({ errorMessage: 'Masih salah' })
		expect(value()).toBe('81277730')
	})

	it.each(['+60 12 345', '006012345'])('selects the dial code of %s', async (text) => {
		const { input, value, code, model } = await mount()

		await input.setValue(text)
		expect(code()).toBe('+60')
		expect(value()).toBe('12345')
		expect(model()).toBe('+6012345')
	})

	it('can have the international number typed one character at a time', async () => {
		const { input, element, code, model } = await mount()

		for (const char of '+600812') await input.setValue(element.value + char)
		expect(code()).toBe('+60')
		expect(element.value).toBe('812')
		expect(model()).toBe('+60812')
	})

	it('keeps an unknown dial code as typed', async () => {
		const { input, value, model } = await mount()

		await input.setValue('+999123')
		expect(value()).toBe('+999123')
		expect(model()).toBe('+999123')
	})

	it('changes the dial code of the number', async () => {
		const { select, model } = await mount('+628127773000')

		await select.setValue('+60')
		expect(model()).toBe('+608127773000')
	})

	it('keeps the zero of an Italian number', async () => {
		const { select, input, value, model } = await mount()

		await select.setValue('+39')
		await input.setValue('06123')
		expect(value()).toBe('06123')
		expect(model()).toBe('+3906123')
	})

	it('splits a saved number into its dial code and the rest', async () => {
		const { value, code, model } = await mount('+6012345')

		expect(code()).toBe('+60')
		expect(value()).toBe('12345')
		expect(model()).toBeUndefined()
	})

	it('shows a saved local number without changing it', async () => {
		const { value, code, model } = await mount('0812-1111')

		expect(code()).toBe('+62')
		expect(value()).toBe('8121111')
		expect(model()).toBeUndefined()
	})

	it('is cleared together with the model', async () => {
		const { value, code } = await mount('+6012345')

		await wrapper.setProps({ modelValue: '' })
		expect(value()).toBe('')
		expect(code()).toBe('+62')
	})

	describe('with an organization', () => {
		const organization = () => useState<{ dialCode: string } | null>('organization')
		beforeEach(() => { organization().value = { dialCode: '+60' } })
		afterEach(() => { organization().value = null })

		it('starts with the dial code of its country', async () => {
			const { input, code, model } = await mount()

			expect(code()).toBe('+60')
			await input.setValue('012345')
			expect(model()).toBe('+6012345')
		})

		it('keeps the dial code of a saved number', async () => {
			const { code, value } = await mount('+628127773000')

			expect(code()).toBe('+62')
			expect(value()).toBe('8127773000')
		})

		it('prefers the given default, also when it changes', async () => {
			const { code } = await mount()

			await wrapper.setProps({ defaultDialCode: '+39' })
			expect(code()).toBe('+39')
		})
	})

	it('keeps the dial code of a typed number when the default changes', async () => {
		const { input, code } = await mount()

		await input.setValue('812')
		await wrapper.setProps({ modelValue: '+62812', defaultDialCode: '+60' })
		expect(code()).toBe('+62')
	})

	it('keeps the caret in place when the zero is removed', async () => {
		const { element, input } = await mount()

		element.value = '0812'
		element.setSelectionRange(2, 2)
		await input.trigger('input')
		expect(element.value).toBe('812')
		expect(element.selectionStart).toBe(1)
	})
})
