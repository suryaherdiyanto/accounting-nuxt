import { z } from 'zod'

const requiredId = (message: string) => z.number({ error: message }).int(message).positive(message)

// Optional, stored as null when empty
const optionalText = (label: string, max: number) => z.string({ error: `${label} tidak valid` }).trim()
	.max(max, `${label} maksimal ${max} karakter`).nullish().transform(value => value || null)

const fiscalMonth = (label: string) => z.coerce.number({ error: `${label} wajib dipilih` }).int(`${label} tidak valid`)
	.min(1, `${label} wajib dipilih`).max(12, `${label} tidak valid`)
const fiscalYear = (label: string) => z.coerce.number({ error: `${label} wajib diisi` }).int(`${label} tidak valid`)
	.min(1900, `${label} tidak valid`).max(2100, `${label} tidak valid`)

// Body of create, with the ids already decoded
export const organizationSchema = z.object({
	name: z.string({ error: 'Nama organisasi wajib diisi' }).trim().min(1, 'Nama organisasi wajib diisi').max(100, 'Nama organisasi maksimal 100 karakter'),
	description: optionalText('Deskripsi', 255),
	email: optionalText('Email', 255).refine(value => value === null || z.email().safeParse(value).success, 'Format email tidak valid'),
	phone: optionalText('Nomor telepon', 20).refine(value => value === null || /^\+?[\d\s()-]+$/.test(value), 'Nomor telepon tidak valid'),
	sector_id: requiredId('Sektor bisnis wajib dipilih'),
	country_id: requiredId('Negara wajib dipilih'),
	currency_id: requiredId('Mata uang wajib dipilih'),
	timezone_id: requiredId('Zona waktu wajib dipilih'),
	fiscal_month_start: fiscalMonth('Bulan awal fiskal'),
	fiscal_year_start: fiscalYear('Tahun awal fiskal'),
	fiscal_month_end: fiscalMonth('Bulan akhir fiskal'),
	fiscal_year_end: fiscalYear('Tahun akhir fiskal'),
}).superRefine((data, ctx) => {
	// Only compare when the fields themselves are valid
	if (ctx.issues.length) return
	if (data.fiscal_year_end < data.fiscal_year_start) {
		ctx.addIssue({ code: 'custom', path: ['fiscal_year_end'], message: 'Tahun akhir fiskal tidak boleh sebelum tahun awal fiskal' })
	} else if (data.fiscal_year_end === data.fiscal_year_start && data.fiscal_month_end < data.fiscal_month_start) {
		ctx.addIssue({ code: 'custom', path: ['fiscal_month_end'], message: 'Bulan akhir fiskal tidak boleh sebelum bulan awal fiskal' })
	}
})

export type OrganizationInput = z.infer<typeof organizationSchema>
