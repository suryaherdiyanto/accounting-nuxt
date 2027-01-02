
export type ProductType = 'physical' | 'digital' | 'service'

export const productTypes: ProductType[] = ['physical', 'digital', 'service']

// Only physical products have a cost price. An unchosen type counts as physical, so the field is there from the start
export const isPhysicalProduct = (type: unknown) => type !== 'digital' && type !== 'service'
