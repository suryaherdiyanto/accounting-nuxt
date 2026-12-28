import { afterEach, describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import AppSelect from '~/components/forms/AppSelect.vue'

const options = [
	{ label: 'Asia/Jakarta', value: 'a' },
	{ label: 'America/New_York', value: 'b' },
	{ label: 'Asia/Tokyo', value: 'c', disabled: true },
	{ label: 'Asia/Makassar', value: 'd' },
]

let wrapper: Awaited<ReturnType<typeof mountSuspended>>
const mount = async (modelValue = '') => {
	wrapper = await mountSuspended(AppSelect, { props: { options, modelValue, filterable: true, placeholder: 'Pilih' }, attachTo: document.body })
	const input = wrapper.find('input')
	return {
		input,
		value: () => (input.element as HTMLInputElement).value,
		labels: () => wrapper.findAll('[role="option"]').map(option => option.text()),
		isOpen: () => input.attributes('aria-expanded') === 'true',
		emitted: () => wrapper.emitted('update:modelValue')?.map(([value]) => value) ?? [],
	}
}
afterEach(() => wrapper.unmount())

describe('AppSelect', () => {
	it('stays a native select by default', async () => {
		wrapper = await mountSuspended(AppSelect, { props: { options, modelValue: 'a' } })

		expect(wrapper.find('select').exists()).toBe(true)
		expect(wrapper.find('input').exists()).toBe(false)
	})

	it('filters the options while typing, ignoring case and punctuation', async () => {
		const { input, labels } = await mount()

		await input.trigger('click')
		expect(labels()).toHaveLength(4)
		await input.setValue('new york')
		expect(labels()).toEqual(['America/New_York'])
		await input.setValue('zzz')
		expect(labels()).toEqual([])
		expect(wrapper.text()).toContain('Data tidak ditemukan')
	})

	it('selects the clicked option, except a disabled one', async () => {
		const { input, isOpen, value, emitted } = await mount()

		await input.trigger('click')
		await wrapper.findAll('[role="option"]')[2]!.trigger('click')
		expect(emitted()).toEqual([])
		await wrapper.findAll('[role="option"]')[1]!.trigger('click')
		expect(emitted()).toEqual(['b'])
		expect(isOpen()).toBe(false)
		await wrapper.setProps({ modelValue: 'b' })
		expect(value()).toBe('America/New_York')
	})

	it('can be used with the keyboard, skipping disabled options', async () => {
		const { input, emitted } = await mount('b')

		await input.trigger('keydown', { key: 'ArrowDown' })
		await input.trigger('keydown', { key: 'ArrowDown' })
		await input.trigger('keydown', { key: 'Enter' })
		expect(emitted()).toEqual(['d'])
	})

	it.each(['blur', 'escape'])('keeps the selected value on %s', async (action) => {
		const { input, isOpen, value, emitted } = await mount('a')

		await input.setValue('tok')
		if (action === 'blur') await input.trigger('blur')
		else await input.trigger('keydown', { key: 'Escape' })
		expect(isOpen()).toBe(false)
		expect(value()).toBe('Asia/Jakarta')
		expect(emitted()).toEqual([])
	})
})
