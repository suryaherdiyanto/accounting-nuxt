import type { ProductFormData } from '~/components/forms/ProductForm.vue'

export type ProductType = 'physical' | 'digital' | 'service'

// Their labels are `product.types.{type}` in the locale files
export const productTypes: ProductType[] = ['physical', 'digital', 'service']

// What the API expects, the image is sent as the id of its file
export const toProductBody = ({ file, ...form }: ProductFormData) => ({ ...form, file_id: file?.id ?? null })
