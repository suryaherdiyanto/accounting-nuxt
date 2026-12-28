import { describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { reactive } from 'vue'
import OrganizationForm from '~/components/forms/OrganizationForm.vue'

const mount = async (end: { fiscal_month_end: string, fiscal_year_end: string | number }) => {
	const model = reactive({
		name: '', description: '', email: '', phone: '', sector_id: '', country_id: '', currency_id: '', timezone_id: '',
		fiscal_month_start: '1', fiscal_year_start: '2026' as string | number, ...end,
	})
	const options = { sectors: [], countries: [], currencies: [], timezones: [] }
	const wrapper = await mountSuspended(OrganizationForm, { props: { id: 'form', modelValue: model, options } })

	// selects: sector, start month, end month
	return { model, wrapper, month: wrapper.findAll('select')[1]!, year: wrapper.findAll('input[type="number"]')[0]! }
}

describe('OrganizationForm', () => {
	it('has filterable countries, currencies and timezones', async () => {
		const { wrapper } = await mount({ fiscal_month_end: '12', fiscal_year_end: '2026' })

		expect(wrapper.findAll('[role="combobox"]').map(input => input.attributes('placeholder'))).toEqual(['Pilih negara', 'Pilih mata uang', 'Pilih zona waktu'])
	})

	it('ends the fiscal period 12 months after the start', async () => {
		const { model, month, year } = await mount({ fiscal_month_end: '12', fiscal_year_end: '2026' })

		await month.setValue('4')
		expect(model).toMatchObject({ fiscal_month_end: '3', fiscal_year_end: 2027 })
		await year.setValue('')
		await year.setValue('2030')
		expect(model).toMatchObject({ fiscal_month_end: '3', fiscal_year_end: 2031 })
		await month.setValue('1')
		expect(model).toMatchObject({ fiscal_month_end: '12', fiscal_year_end: 2030 })
	})

	it('keeps a customised end', async () => {
		const { model, month } = await mount({ fiscal_month_end: '6', fiscal_year_end: '2027' })

		await month.setValue('4')
		expect(model).toMatchObject({ fiscal_month_end: '6', fiscal_year_end: '2027' })
	})
})
