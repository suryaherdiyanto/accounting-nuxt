import { z } from 'zod'

// Query string of the list
export const querySchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	per_page: z.coerce.number().int().min(1).max(100).default(15),
	search: z.string().trim().optional(),
})

// Body of create and edit, the optional fields are stored as null when empty
export const customerSchema = z.object({
	name: z.string({ error: 'errors.customer.name.required' }).trim().min(1, 'errors.customer.name.required').max(255, 'errors.customer.name.max'),
	phone: z.string({ error: 'errors.customer.phone.required' }).trim().min(1, 'errors.customer.phone.required').max(30, 'errors.customer.phone.max'),
	email: z.string({ error: 'errors.customer.email.invalid' }).trim().max(255, 'errors.customer.email.max').nullish().transform(value => value || null)
		.refine(value => value === null || z.email().safeParse(value).success, 'errors.customer.email.format'),
	address: z.string({ error: 'errors.customer.address.invalid' }).trim().nullish().transform(value => value || null),
})

export type CustomerInput = z.infer<typeof customerSchema>
