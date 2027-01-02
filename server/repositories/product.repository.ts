import { and, eq, ilike, isNull, or } from "drizzle-orm";
import { db } from "../database";
import { categoriesProducts, Category, FileManager, NewProduct, Product, products } from "../database/schema";
import { toFilters } from "../utils/search";

export type ProductSearchable = {
    name?: string,
}

export type ProductQuery = {
    search?: ProductSearchable,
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

    return await db.query.products.findMany({
        where: {
            organizationId: organizationId,
            deletedAt: { isNull: true },
            ...(filters.length > 0 && { OR: filters })
        },
        with: withRelations,
        limit: query.limit,
        offset: query.offset,
        // id as tie-breaker keeps pagination stable
        orderBy: {
            name: "asc",
            id: "asc"
        }
    })
}

const countQuery = async (organizationId: number, query: ProductQuery): Promise<number> => {
    const filters = toFilters(query.search).map(([column, pattern]) => ilike(products[column], pattern))

    return await db.$count(products, and(
        eq(products.organizationId, organizationId),
        isNull(products.deletedAt),
        or(...filters)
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
