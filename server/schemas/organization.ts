import { z } from 'zod'

const requiredId = (message: string) => z.number({ error: message }).int(message).positive(message)

// Optional, stored as null when empty
const optionalText = (label: string, max: number) => z.string({ error: `${label} tidak valid` }).trim()
	.max(max, `${label} maksimal ${max} karakter`).nullish().transform(value => value || null)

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
	fiscal_month_start: z.coerce.number({ error: 'Bulan awal fiskal wajib dipilih' }).int('Bulan awal fiskal tidak valid').min(1, 'Bulan awal fiskal wajib dipilih').max(12, 'Bulan awal fiskal tidak valid'),
	fiscal_year_start: z.coerce.number({ error: 'Tahun awal fiskal wajib diisi' }).int('Tahun awal fiskal tidak valid').min(1900, 'Tahun awal fiskal tidak valid').max(2100, 'Tahun awal fiskal tidak valid'),
})

export type OrganizationInput = z.infer<typeof organizationSchema>
