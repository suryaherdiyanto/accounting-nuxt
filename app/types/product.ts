import type { UploadedFile } from "~~/shared/upload"

export type ProductFormData = {
    name: string
    productType: ProductType | ''
    costPrice: number | null
    sellingPrice: number | null
    includeTax: boolean
    description: string
    categories: { id: string, name: string }[]
    // The uploaded image
    file: Pick<UploadedFile, 'id' | 'filename'> | null
}