import type { ProductWithFile } from '../../repositories/product.repository'
import { encodeId } from '../hashid'

// What the client gets: obfuscated ids, without the internal columns
export const toProductResponse = ({ id, name, sku, productType, cost_price, selling_price, include_tax, description, file, created_at, updated_at }: ProductWithFile) => ({
	id: encodeId(id),
	name,
	sku,
	product_type: productType,
	cost_price,
	selling_price,
	include_tax,
	description,
	// Only its name, files can't be downloaded yet
	file: file && { id: encodeId(file.id), filename: file.filename },
	created_at,
	updated_at,
})
