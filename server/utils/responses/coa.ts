import type { ChartOfAccount } from '../../database/schema'
import { encodeId } from '../hashid'

// What the client gets: obfuscated id, without the internal columns
export const toCoaResponse = ({ id, organization_id, deleted_at, ...coa }: ChartOfAccount) => ({
	id: encodeId(id),
	...coa,
})
