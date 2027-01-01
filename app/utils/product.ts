import type { ProductFormData } from '~/components/forms/ProductForm.vue'

// What the API expects, the image is sent as the id of its file
export const toProductBody = ({ file, ...form }: ProductFormData) => ({ ...form, file_id: file?.id ?? null })
