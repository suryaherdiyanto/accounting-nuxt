import { and, eq, ilike, isNull, or } from "drizzle-orm";
import { db } from "../database";
import { FileManager, NewProduct, Product, products } from "../database/schema";

export type ProductSearchable = {
    // Matches the name or the SKU
    keyword?: string,
}

export type ProductQuery = {
    search?: ProductSearchable,
    limit: number,
    offset: number
}

// With its image, if it has one
export type ProductWithFile = Product & { file: FileManager | null }

// The wildcards of LIKE are escaped to match them literally
const escapeLike = (value: string) => value.replace(/[\\%_]/g, '\\$&')

// Scoped to the organization and ignores soft-deleted rows
const findByIdAndOrganizationId = async (organizationId: number, id: number): Promise<ProductWithFile | null> => {
    const result = await db.query.products.findFirst({
        where: {
            id: id,
            organizationId: organizationId,
            deleted_at: { isNull: true }
        },
        with: {
            file: true
        }
    })

    return result || null
}

// Case insensitive
const findBySku = async (organizationId: number, sku: string): Promise<Product | null> => {
    const result = await db.query.products.findFirst({
        where: {
            organizationId: organizationId,
            sku: { ilike: escapeLike(sku) },
            deleted_at: { isNull: true }
        }
    })

    return result || null
}

const query = async (organizationId: number, query: ProductQuery): Promise<ProductWithFile[]> => {
    const pattern = `%${escapeLike(query.search?.keyword || '')}%`

    return await db.query.products.findMany({
        where: {
            organizationId: organizationId,
            OR: [
                { name: { ilike: pattern } },
                { sku: { ilike: pattern } }
            ],
            deleted_at: { isNull: true }
        },
        with: {
            file: true
        },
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
    const pattern = `%${escapeLike(query.search?.keyword || '')}%`

    return await db.$count(products, and(
        eq(products.organizationId, organizationId),
        isNull(products.deleted_at),
        or(ilike(products.name, pattern), ilike(products.sku, pattern))
    ))
}

// organizationId comes from the `organizationId` argument, so callers don't pass it in the data
const create = async (organizationId: number, data: Omit<NewProduct, "organizationId">): Promise<Product | null> => {
    const result = await db.insert(products).values({ ...data, organizationId }).returning()

    return result[0] || null
}

type UpdateProduct = Partial<Omit<NewProduct, "id" | "organizationId" | "created_at" | "updated_at" | "deleted_at">>

const update = async (organizationId: number, id: number, data: UpdateProduct): Promise<Product | null> => {
    const result = await db.update(products)
        .set({ ...data, updated_at: new Date() })
        .where(and(eq(products.id, id), eq(products.organizationId, organizationId), isNull(products.deleted_at)))
        .returning()

    return result[0] || null
}

// Soft delete, the row stays for the audit trail
const remove = async (organizationId: number, id: number): Promise<boolean> => {
    const result = await db.update(products)
        .set({ deleted_at: new Date() })
        .where(and(eq(products.id, id), eq(products.organizationId, organizationId), isNull(products.deleted_at)))
        .returning({ id: products.id })

    return result.length > 0
}

export default {
    findByIdAndOrganizationId,
    findBySku,
    query,
    countQuery,
    create,
    update,
    remove
}
