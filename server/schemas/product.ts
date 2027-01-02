import { z } from 'zod'
import type { ProductSortable } from '../repositories/product.repository'
import { SortOrder } from '../types/sort'

export const productTypes = ['physical', 'digital', 'service'] as const

// The largest value of a numeric(12, 2) column
const MAX_PRICE = 9_999_999_999.99

// Columns the list may be ordered by, must match `ProductSortable` in the repository
export const sortableColumns = ['sellingPrice'] as const satisfies readonly (keyof ProductSortable)[]

// Query string of the list
export const querySchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	per_page: z.coerce.number().int().min(1).max(100).default(15),
	search: z.string().trim().optional(),
	// Obfuscated ids of the categories to filter on, separated by commas
	category: z.string().optional(),
	type: z.enum(productTypes).optional(),
	sort: z.enum(sortableColumns).optional(),
	order: z.enum(SortOrder).default(SortOrder.ASC),
})

const priceSchema = (field: 'cost_price' | 'selling_price') => z
	.number({ error: (issue) => issue.input === undefined || issue.input === null || issue.input === '' ? `errors.product.${field}.required` : `errors.product.${field}.invalid` })
	.min(0, `errors.product.${field}.min`)
	.max(MAX_PRICE, `errors.product.${field}.max`)
	.refine(value => Number(value.toFixed(2)) === value, `errors.product.${field}.decimals`)

// Body of create and edit of a physical product. The `_iso` prices are not part of it, they are computed by the service
export const productSchema = z.object({
	name: z.string({ error: 'errors.product.name.required' }).trim().min(1, 'errors.product.name.required').max(255, 'errors.product.name.max'),
	productType: z.enum(productTypes, { error: (issue) => issue.input === undefined || issue.input === '' ? 'errors.product.product_type.required' : 'errors.product.product_type.invalid' }),
	costPrice: priceSchema('cost_price'),
	sellingPrice: priceSchema('selling_price'),
	includeTax: z.boolean({ error: 'errors.product.include_tax.invalid' }).default(false),
	description: z.string({ error: 'errors.product.description.invalid' }).trim().nullish().transform(value => value || null),
	// The image, the service checks whether it may be used
	file_id: z.number({ error: 'errors.product.file_id.notFound' }).nullish().transform(value => value ?? null),
	// The service checks they are categories of the organization
	category_ids: z.array(z.number({ error: 'errors.product.category_ids.notFound' }), { error: 'errors.product.category_ids.invalid' })
		.default([])
		.transform(ids => [...new Set(ids)]),
})

// Services and digital products have no cost price, whatever is sent is dropped
export const nonPhysicalProductSchema = productSchema.extend({
	costPrice: z.unknown().optional().transform(() => null),
})

export type ProductInput = z.infer<typeof productSchema> | z.infer<typeof nonPhysicalProductSchema>
