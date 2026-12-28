import { z } from 'zod'
import type { ChartOfAccountSortable } from '../repositories/coa.repository'
import { SortOrder } from '../types/sort'

export const accountTypes = ['Assets', 'Liabilities', 'Equity', 'Income', 'Expenses'] as const
// Columns the list may be ordered by, must match `ChartOfAccountSortable` in the repository
export const sortableColumns = ['created_at', 'updated_at', 'balance'] as const satisfies readonly (keyof ChartOfAccountSortable)[]

// Query string of the list
export const querySchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	per_page: z.coerce.number().int().min(1).max(100).default(15),
	search: z.string().trim().optional(),
	sort: z.enum(sortableColumns).optional(),
	order: z.enum(SortOrder).default(SortOrder.ASC),
})

// Body of create and edit
export const coaSchema = z.object({
	code: z.string({ error: 'errors.coa.code.required' }).trim().min(1, 'errors.coa.code.required').max(20, 'errors.coa.code.max'),
	name: z.string({ error: 'errors.coa.name.required' }).trim().min(1, 'errors.coa.name.required').max(100, 'errors.coa.name.max'),
	account_type: z.enum(accountTypes, { error: (issue) => issue.input === undefined || issue.input === '' ? 'errors.coa.account_type.required' : 'errors.coa.account_type.invalid' }),
})

export type ChartOfAccountInput = z.infer<typeof coaSchema>
