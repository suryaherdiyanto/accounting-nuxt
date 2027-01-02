import { and, eq, ilike, inArray, isNull, or } from "drizzle-orm";
import { db } from "../database";
import { categoriesProducts, category, Category, FileManager, NewProduct, Product, products } from "../database/schema";
import { SortOrder } from "../types/sort";
import { toFilters } from "../utils/search";

export type ProductSearchable = {
    name?: string,
}

export type ProductFilterable = {
    // Products in any of them
    categoryIds?: number[],
    productType?: Product["productType"],
}

export type ProductSortable = {
    sellingPrice?: SortOrder,
}

export type ProductQuery = {
    search?: ProductSearchable,
    filter?: ProductFilterable,
    sort?: ProductSortable,
    limit: number,
    offset: number
}

// With its image, if it has one, and its categories
export type ProductWithRelations = Product & { file: FileManager | null, categories: Category[] }

// Soft-deleted categories stay linked, but are not returned
const withRelations = {
    file: true,
    categories: {
        where: { deletedAt: { isNull: true } },
        orderBy: { name: "asc", id: "asc" }
    }
} as const

// Scoped to the organization and ignores soft-deleted rows
const findByIdAndOrganizationId = async (organizationId: number, id: number): Promise<ProductWithRelations | null> => {
    const result = await db.query.products.findFirst({
        where: {
            id: id,
            organizationId: organizationId,
            deletedAt: { isNull: true }
        },
        with: withRelations
    })

    return result || null
}

const query = async (organizationId: number, query: ProductQuery): Promise<ProductWithRelations[]> => {
    const filters = toFilters(query.search).map(([column, pattern]) => ({ [column]: { ilike: pattern } }))

    const { categoryIds, productType } = query.filter ?? {}

    return await db.query.products.findMany({
        where: {
            organizationId: organizationId,
            deletedAt: { isNull: true },
            ...(filters.length > 0 && { OR: filters }),
            ...(productType && { productType }),
            // A relation filter, a product in several of them is still returned once
            ...(categoryIds?.length && { categories: { id: { in: categoryIds }, deletedAt: { isNull: true } } })
        },
        with: withRelations,
        limit: query.limit,
        offset: query.offset,
        // The requested order first, then by name. id as tie-breaker keeps pagination stable
        orderBy: {
            ...query.sort,
            name: "asc",
            id: "asc"
        }
    })
}

// Products linked to any of the categories, deleted ones don't count
const inCategories = (categoryIds: number[]) => inArray(products.id, db.select({ id: categoriesProducts.productId })
    .from(categoriesProducts)
    .innerJoin(category, eq(category.id, categoriesProducts.categoryId))
    .where(and(inArray(category.id, categoryIds), isNull(category.deletedAt))))

const countQuery = async (organizationId: number, query: ProductQuery): Promise<number> => {
    const filters = toFilters(query.search).map(([column, pattern]) => ilike(products[column], pattern))

    const { categoryIds, productType } = query.filter ?? {}

    return await db.$count(products, and(
        eq(products.organizationId, organizationId),
        isNull(products.deletedAt),
        or(...filters),
        productType ? eq(products.productType, productType) : undefined,
        categoryIds?.length ? inCategories(categoryIds) : undefined
    ))
}

// organizationId comes from the `organizationId` argument, so callers don't pass it in the data
const create = async (organizationId: number, data: Omit<NewProduct, "organizationId">, categoryIds: number[]): Promise<Product | null> => {
    return await db.transaction(async (tx) => {
        const [product] = await tx.insert(products).values({ ...data, organizationId }).returning()

        if (product && categoryIds.length) {
            await tx.insert(categoriesProducts).values(categoryIds.map(categoryId => ({ categoryId, productId: product.id })))
        }

        return product || null
    })
}

type UpdateProduct = Partial<Omit<NewProduct, "id" | "organizationId" | "created_at" | "updated_at" | "deletedAt">>

// `categoryIds` replaces the categories of the product
const update = async (organizationId: number, id: number, data: UpdateProduct, categoryIds: number[]): Promise<Product | null> => {
    return await db.transaction(async (tx) => {
        const [product] = await tx.update(products)
            .set({ ...data, updatedAt: new Date() })
            .where(and(eq(products.id, id), eq(products.organizationId, organizationId), isNull(products.deletedAt)))
            .returning()

        if (!product) return null

        await tx.delete(categoriesProducts).where(eq(categoriesProducts.productId, id))
        if (categoryIds.length) {
            await tx.insert(categoriesProducts).values(categoryIds.map(categoryId => ({ categoryId, productId: id })))
        }

        return product
    })
}

// Soft delete, the row stays for the audit trail
const remove = async (organizationId: number, id: number): Promise<boolean> => {
    const result = await db.update(products)
        .set({ deletedAt: new Date() })
        .where(and(eq(products.id, id), eq(products.organizationId, organizationId), isNull(products.deletedAt)))
        .returning({ id: products.id })

    return result.length > 0
}

export default {
    findByIdAndOrganizationId,
    query,
    countQuery,
    create,
    update,
    remove
}
