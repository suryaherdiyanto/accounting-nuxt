import { z } from 'zod'

// Query string of the list
export const querySchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	per_page: z.coerce.number().int().min(1).max(100).default(15),
	search: z.string().trim().optional(),
})

// Body of create and edit, an empty slug is derived from the name
export const categorySchema = z.object({
	name: z.string({ error: 'Nama kategori wajib diisi' }).trim().min(1, 'Nama kategori wajib diisi').max(50, 'Nama kategori maksimal 50 karakter'),
	slug: z.string({ error: 'Slug tidak valid' }).trim().max(50, 'Slug maksimal 50 karakter').optional(),
	// Optional, stored as null when empty
	description: z.string({ error: 'Deskripsi tidak valid' }).trim().max(255, 'Deskripsi maksimal 255 karakter').nullish().transform(value => value || null),
})

export type CategoryInput = z.infer<typeof categorySchema>
