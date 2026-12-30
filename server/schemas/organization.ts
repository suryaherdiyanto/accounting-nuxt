import { z } from 'zod'

// The messages are keys of the locale files
const key = (field: string, rule: string) => `errors.organization.${field}.${rule}`

const requiredId = (field: string) => z.number({ error: key(field, 'required') }).int(key(field, 'required')).positive(key(field, 'required'))

// Optional, stored as null when empty
const optionalText = (field: string, max: number) => z.string({ error: key(field, 'invalid') }).trim()
	.max(max, key(field, 'max')).nullish().transform(value => value || null)

const fiscalMonth = (field: string) => z.coerce.number({ error: key(field, 'required') }).int(key(field, 'invalid'))
	.min(1, key(field, 'required')).max(12, key(field, 'invalid'))
const fiscalYear = (field: string) => z.coerce.number({ error: key(field, 'required') }).int(key(field, 'invalid'))
	.min(1900, key(field, 'invalid')).max(2100, key(field, 'invalid'))

// Body of create, with the ids already decoded
export const organizationSchema = z.object({
	name: z.string({ error: key('name', 'required') }).trim().min(1, key('name', 'required')).max(100, key('name', 'max')),
	description: optionalText('description', 255),
	email: optionalText('email', 255).refine(value => value === null || z.email().safeParse(value).success, key('email', 'format')),
	phone: optionalText('phone', 20).refine(value => value === null || /^\+?[\d\s()-]+$/.test(value), key('phone', 'invalid')),
	sectorId: requiredId('sectorId'),
	countryId: requiredId('countryId'),
	currencyId: requiredId('currencyId'),
	timezoneId: requiredId('timezoneId'),
	fiscalMonthStart: fiscalMonth('fiscalMonthStart'),
	fiscalYearStart: fiscalYear('fiscalYearStart'),
	fiscalMonthEnd: fiscalMonth('fiscalMonthEnd'),
	fiscalYearEnd: fiscalYear('fiscalYearEnd'),
}).superRefine((data, ctx) => {
	// Only compare when the fields themselves are valid
	if (ctx.issues.length) return
	if (data.fiscalYearEnd < data.fiscalYearStart) {
		ctx.addIssue({ code: 'custom', path: ['fiscalYearEnd'], message: key('fiscalYearEnd', 'beforeStart') })
	} else if (data.fiscalYearEnd === data.fiscalYearStart && data.fiscalMonthEnd < data.fiscalMonthStart) {
		ctx.addIssue({ code: 'custom', path: ['fiscalMonthEnd'], message: key('fiscalMonthEnd', 'beforeStart') })
	}
})

export type OrganizationInput = z.infer<typeof organizationSchema>
