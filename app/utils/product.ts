import type { ProductFormData } from '~/types/product'

// What the API expects, the image and the categories are sent as their ids
export const toProductBody = ({ file, categories, ...form }: ProductFormData) => ({ ...form, file_id: file?.id ?? null, category_ids: categories.map(category => category.id) })
