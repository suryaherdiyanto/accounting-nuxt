import organizationService from '~~/server/services/organization.service'
import { requireUserId } from '~~/server/utils/auth'
import { encodeId } from '~~/server/utils/hashid'

const toOption = ({ id, name }: { id: number, name: string | null }) => ({ value: encodeId(id), label: name ?? '-' })

// Choices of the selects on the organization form
export default defineEventHandler(async (event) => {
	await requireUserId(event)
	const { sectors, countries, currencies, timezones } = await organizationService.getOptions()

	return {
		sectors: sectors.map(toOption),
		countries: countries.map(({ dialCode, ...country }) => ({ ...toOption(country), dialCode })),
		currencies: currencies.map(({ id, name, code }) => toOption({ id, name: `${code} - ${name}` })),
		timezones: timezones.map(toOption),
	}
})
