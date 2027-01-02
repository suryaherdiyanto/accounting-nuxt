import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { nextTick } from 'vue'
import AppMultiSelect from '~/components/forms/AppMultiSelect.vue'

const options = [
	{ label: 'Bahan Baku', value: 'a' },
	{ label: 'Barang Jadi', value: 'b' },
	{ label: 'Jasa', value: 'c' },
]

let wrapper: Awaited<ReturnType<typeof mountSuspended>>
const mount = async (modelValue: typeof options = [], props: Record<string, unknown> = {}) => {
	wrapper = await mountSuspended(AppMultiSelect, {
		props: { options, modelValue, creatable: true, 'onUpdate:modelValue': (value: unknown) => wrapper.setProps({ modelValue: value }), ...props },
		attachTo: document.body,
	})
	// Only after mounting, which needs the real ones
	vi.useFakeTimers()
	const input = wrapper.find('input')

	return {
		input,
		// Types and waits for the debounce
		type: async (text: string) => {
			await input.setValue(text)
			await vi.advanceTimersByTimeAsync(300)
		},
		labels: () => wrapper.findAll('[role="option"]').map(option => option.text()),
		option: (index: number) => wrapper.findAll('[role="option"]')[index]!,
		selected: () => (wrapper.props('modelValue') as typeof options).map(option => option.label),
		isOpen: () => input.attributes('aria-expanded') === 'true',
	}
}
afterEach(() => {
	wrapper.unmount()
	vi.useRealTimers()
})

describe('AppMultiSelect', () => {
	it('selects several options and stays open', async () => {
		const { input, option, selected, isOpen } = await mount()

		await input.trigger('click')
		await option(0).trigger('click')
		await option(2).trigger('click')
		expect(selected()).toEqual(['Bahan Baku', 'Jasa'])
		expect(isOpen()).toBe(true)
		// Clicking a selected one again unselects it
		await option(0).trigger('click')
		expect(selected()).toEqual(['Jasa'])
	})

	it('removes a selected one with its button or backspace', async () => {
		const { input, selected } = await mount([...options])

		await wrapper.find('button[aria-label="Hapus Barang Jadi"]').trigger('click')
		expect(selected()).toEqual(['Bahan Baku', 'Jasa'])
		await input.trigger('keydown', { key: 'Backspace' })
		expect(selected()).toEqual(['Bahan Baku'])
	})

	it('opens from anywhere in the box, but not when removing', async () => {
		const { input, isOpen, selected } = await mount([options[0]!, options[1]!])
		const box = input.element.parentElement!
		// The selected ones are inside it
		expect(box.textContent).toContain('Bahan Baku')

		await wrapper.find('button[aria-label="Hapus Barang Jadi"]').trigger('mousedown')
		await wrapper.find('button[aria-label="Hapus Barang Jadi"]').trigger('click')
		expect(selected()).toEqual(['Bahan Baku'])
		expect(isOpen()).toBe(false)

		box.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))
		await nextTick()
		expect(isOpen()).toBe(true)
		expect(document.activeElement).toBe(input.element)
	})

	it('filters the options and emits the search once typing stops', async () => {
		const { input, labels } = await mount([], { creatable: false })

		await input.trigger('click')
		await input.setValue('bar')
		await vi.advanceTimersByTimeAsync(299)
		expect(wrapper.emitted('search')).toEqual([['']])
		await vi.advanceTimersByTimeAsync(1)
		expect(wrapper.emitted('search')).toEqual([[''], ['bar']])
		expect(labels()).toEqual(['Barang Jadi'])
	})

	it('offers to create a name that does not exist', async () => {
		const { input, type, labels, option } = await mount()

		await input.setValue('Alat')
		// Not before the search is done
		expect(labels()).toEqual([])
		await vi.advanceTimersByTimeAsync(300)
		expect(labels()).toEqual(['Tambah "Alat"'])
		await option(0).trigger('click')
		expect(wrapper.emitted('create')).toEqual([['Alat']])

		await type('jasa')
		expect(labels()).toEqual(['Jasa'])
	})

	it('does not offer it while loading, or when not creatable', async () => {
		const { type, labels } = await mount([], { loading: true })
		await type('Alat')
		expect(labels()).toEqual([])

		await wrapper.setProps({ loading: false, creatable: false })
		expect(labels()).toEqual([])
		expect(wrapper.text()).toContain('Data tidak ditemukan')
	})

	it('can be used with the keyboard, and only submits the form when closed', async () => {
		const { input, type, selected, isOpen } = await mount()
		// Whether the form would not be submitted
		const enter = async () => {
			const event = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true })
			input.element.dispatchEvent(event)
			await nextTick()
			return event.defaultPrevented
		}

		await type('ba')
		await input.trigger('keydown', { key: 'ArrowDown' })
		expect(await enter()).toBe(true)
		expect(selected()).toEqual(['Barang Jadi'])

		await type('Alat')
		expect(await enter()).toBe(true)
		expect(wrapper.emitted('create')).toEqual([['Alat']])

		await input.trigger('keydown', { key: 'Escape' })
		expect(isOpen()).toBe(false)
		expect(await enter()).toBe(false)
	})
})
