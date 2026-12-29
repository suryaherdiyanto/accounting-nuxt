import { z } from 'zod'

// Query string of the list
export const querySchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	per_page: z.coerce.number().int().min(1).max(100).default(15),
	search: z.string().trim().optional(),
})

// Body of create and edit, the optional fields are stored as null when empty
export const vendorSchema = z.object({
	name: z.string({ error: 'errors.vendor.name.required' }).trim().min(1, 'errors.vendor.name.required').max(255, 'errors.vendor.name.max'),
	phone: z.string({ error: 'errors.vendor.phone.required' }).trim().min(1, 'errors.vendor.phone.required').max(30, 'errors.vendor.phone.max'),
	email: z.string({ error: 'errors.vendor.email.invalid' }).trim().max(255, 'errors.vendor.email.max').nullish().transform(value => value || null)
		.refine(value => value === null || z.email().safeParse(value).success, 'errors.vendor.email.invalid'),
	address: z.string({ error: 'errors.vendor.address.invalid' }).trim().nullish().transform(value => value || null),
})

export type VendorInput = z.infer<typeof vendorSchema>
