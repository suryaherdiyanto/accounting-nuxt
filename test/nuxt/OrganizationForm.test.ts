import { describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { nextTick, reactive } from 'vue'
import OrganizationForm from '~/components/forms/OrganizationForm.vue'

const mount = async (end: { fiscalMonthEnd: string, fiscalYearEnd: string | number }) => {
	const model = reactive({
		name: '', description: '', email: '', phone: '', sectorId: '', countryId: '', currencyId: '', timezoneId: '',
		fiscalMonthStart: '1', fiscalYearStart: '2026' as string | number, ...end,
	})
	const options = { sectors: [], countries: [], currencies: [], timezones: [] }
	const wrapper = await mountSuspended(OrganizationForm, { props: { id: 'form', modelValue: model, options } })

	// selects: sector, start month, end month
	return { model, wrapper, month: wrapper.findAll('select')[1]!, year: wrapper.findAll('input[type="number"]')[0]! }
}

describe('OrganizationForm', () => {
	it('has filterable countries, currencies and timezones', async () => {
		const { wrapper } = await mount({ fiscalMonthEnd: '12', fiscalYearEnd: '2026' })

		expect(wrapper.findAll('[role="combobox"]').map(input => input.attributes('placeholder'))).toEqual(['Pilih negara', 'Pilih mata uang', 'Pilih zona waktu'])
	})

	it('uses the dial code of the selected country for the phone', async () => {
		const { model, wrapper } = await mount({ fiscalMonthEnd: '12', fiscalYearEnd: '2026' })
		const phone = wrapper.find('input[type="tel"]')

		await wrapper.setProps({ options: { sectors: [], countries: [{ label: 'Malaysia', value: 'my', dialCode: '+60' }], currencies: [], timezones: [] } })
		model.countryId = 'my'
		await nextTick()
		await phone.setValue('012345')
		expect(model.phone).toBe('+6012345')
	})

	it('ends the fiscal period 12 months after the start', async () => {
		const { model, month, year } = await mount({ fiscalMonthEnd: '12', fiscalYearEnd: '2026' })

		await month.setValue('4')
		expect(model).toMatchObject({ fiscalMonthEnd: '3', fiscalYearEnd: 2027 })
		await year.setValue('')
		await year.setValue('2030')
		expect(model).toMatchObject({ fiscalMonthEnd: '3', fiscalYearEnd: 2031 })
		await month.setValue('1')
		expect(model).toMatchObject({ fiscalMonthEnd: '12', fiscalYearEnd: 2030 })
	})

	it('keeps a customised end', async () => {
		const { model, month } = await mount({ fiscalMonthEnd: '6', fiscalYearEnd: '2027' })

		await month.setValue('4')
		expect(model).toMatchObject({ fiscalMonthEnd: '6', fiscalYearEnd: '2027' })
	})
})
