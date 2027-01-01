import { describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { nextTick, reactive } from 'vue'
import OrganizationForm from '~/components/forms/OrganizationForm.vue'

const mount = async () => {
	const model = reactive({
		name: '', description: '', email: '', phone: '', sectorId: '', countryId: '', currencyId: '', timezoneId: '',
		fiscalDate: '1' as string | number, fiscalMonth: '1' as string | number,
	})
	const options = { sectors: [], countries: [], currencies: [], timezones: [] }
	const wrapper = await mountSuspended(OrganizationForm, { props: { id: 'form', modelValue: model, options } })

	// selects: sector, fiscal date, fiscal month
	return { model, wrapper, date: wrapper.findAll('select')[1]!, month: wrapper.findAll('select')[2]! }
}

describe('OrganizationForm', () => {
	it('has filterable countries, currencies and timezones', async () => {
		const { wrapper } = await mount()

		expect(wrapper.findAll('[role="combobox"]').map(input => input.attributes('placeholder'))).toEqual(['Pilih negara', 'Pilih mata uang', 'Pilih zona waktu'])
	})

	it('uses the dial code of the selected country for the phone', async () => {
		const { model, wrapper } = await mount()
		const phone = wrapper.find('input[type="tel"]')

		await wrapper.setProps({ options: { sectors: [], countries: [{ label: 'Malaysia', value: 'my', dialCode: '+60' }], currencies: [], timezones: [] } })
		model.countryId = 'my'
		await nextTick()
		await phone.setValue('012345')
		expect(model.phone).toBe('+6012345')
	})

	it('picks the day and month the fiscal year starts', async () => {
		const { model, date, month } = await mount()

		expect(date.findAll('option:not([disabled])')).toHaveLength(31)
		expect(month.findAll('option:not([disabled])')).toHaveLength(12)
		await date.setValue('15')
		await month.setValue('4')
		expect(model).toMatchObject({ fiscalDate: '15', fiscalMonth: '4' })
	})
})
