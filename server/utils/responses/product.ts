import type { ProductWithFile } from '../../repositories/product.repository'
import { encodeId } from '../hashid'

// What the client gets: obfuscated ids, without the internal columns
export const toProductResponse = ({ id, name, sku, productType, costPrice, sellingPrice, includeTax, description, file, createdAt, updatedAt }: ProductWithFile) => ({
	id: encodeId(id),
	name,
	sku,
	productType,
	costPrice,
	sellingPrice,
	includeTax,
	description,
	// Only its name, files can't be downloaded yet
	file: file && { id: encodeId(file.id), filename: file.filename },
	createdAt,
	updatedAt,
})
