import { z } from 'zod'

// Query string of the list
export const querySchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	per_page: z.coerce.number().int().min(1).max(100).default(15),
	search: z.string().trim().optional(),
})

// Body of create and edit, an empty slug is derived from the name
export const categorySchema = z.object({
	name: z.string({ error: 'errors.category.name.required' }).trim().min(1, 'errors.category.name.required').max(50, 'errors.category.name.max'),
	slug: z.string({ error: 'errors.category.slug.invalid' }).trim().max(50, 'errors.category.slug.max').optional(),
	// Optional, stored as null when empty
	description: z.string({ error: 'errors.category.description.invalid' }).trim().max(255, 'errors.category.description.max').nullish().transform(value => value || null),
})

export type CategoryInput = z.infer<typeof categorySchema>
