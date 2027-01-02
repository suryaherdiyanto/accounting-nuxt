import type { ProductWithRelations } from '../../repositories/product.repository'
import { encodeId } from '../hashid'

// What the client gets: obfuscated ids, without the internal columns
export const toProductResponse = ({ id, name, productType, costPrice, sellingPrice, includeTax, description, file, categories, createdAt, updatedAt }: ProductWithRelations) => ({
	id: encodeId(id),
	name,
	productType,
	costPrice,
	sellingPrice,
	includeTax,
	description,
	// Only its name, files can't be downloaded yet
	file: file && { id: encodeId(file.id), filename: file.filename },
	categories: categories.map(category => ({ id: encodeId(category.id), name: category.name })),
	createdAt,
	updatedAt,
})
