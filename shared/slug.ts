// Matches the `slug` column length
export const SLUG_MAX_LENGTH = 50

// "Alat Tulis & Kantor" -> "alat-tulis-kantor", used by the category form and the API
export const slugify = (value: string): string =>
	value
		.normalize('NFKD')
		// drop the accents split off by the normalization
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+/, '')
		.slice(0, SLUG_MAX_LENGTH)
		.replace(/-+$/, '')