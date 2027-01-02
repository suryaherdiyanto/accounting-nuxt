import { and, eq, ilike, isNull } from "drizzle-orm";
import { db } from "../database";
import { category, Category, NewCategory } from "../database/schema";
import { escapeLike } from "../utils/search";

export type CategorySearchable = {
    name?: string,
}

export type CategoryQuery = {
    search?: CategorySearchable,
    limit: number,
    offset: number
}

// Scoped to the organization and ignores soft-deleted rows
const findByIdAndOrganizationId = async (organizationId: number, id: number): Promise<Category | null> => {
    const result = await db.query.category.findFirst({
        where: {
            id: id,
            organizationId: organizationId,
            deletedAt: { isNull: true }
        }
    })

    return result || null
}

const findByIdsAndOrganizationId = async (organizationId: number, ids: number[]): Promise<Category[]> => {
    return await db.query.category.findMany({
        where: {
            id: { in: ids },
            organizationId: organizationId,
            deletedAt: { isNull: true }
        },
        orderBy: {
            name: "asc",
            id: "asc"
        }
    })
}

const findBySlug = async (organizationId: number, slug: string): Promise<Category | null> => {
    const result = await db.query.category.findFirst({
        where: {
            organizationId: organizationId,
            slug: slug,
            deletedAt: { isNull: true }
        }
    })

    return result || null
}

// Case insensitive, the wildcards of LIKE are escaped to match them literally
const findByName = async (organizationId: number, name: string): Promise<Category | null> => {
    const result = await db.query.category.findFirst({
        where: {
            organizationId: organizationId,
            name: { ilike: escapeLike(name) },
            deletedAt: { isNull: true }
        }
    })

    return result || null
}

const query = async (organizationId: number, query: CategoryQuery): Promise<Category[]> => {
    return await db.query.category.findMany({
        where: {
            organizationId: organizationId,
            name: { ilike: `%${query.search?.name || ''}%` },
            deletedAt: { isNull: true }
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

const countQuery = async (organizationId: number, query: CategoryQuery): Promise<number> => {
    return await db.$count(category, and(
        eq(category.organizationId, organizationId),
        isNull(category.deletedAt),
        ilike(category.name, `%${query.search?.name || ''}%`)
    ))
}

const countByOrganizationId = async (organizationId: number): Promise<number> => {
    return await db.$count(category, and(eq(category.organizationId, organizationId), isNull(category.deletedAt)))
}

// organizationId comes from the `organizationId` argument, so callers don't pass it in the data
const create = async (organizationId: number, data: Omit<NewCategory, "organizationId">): Promise<Category | null> => {
    const result = await db.insert(category).values({ ...data, organizationId }).returning()

    return result[0] || null
}

const createMany = async (organizationId: number, data: Omit<NewCategory, "organizationId">[]) => {
    await db.insert(category).values(data.map(item => ({ ...item, organizationId })))
}

type UpdateCategory = Partial<Pick<NewCategory, "name" | "slug" | "description">>

const update = async (organizationId: number, id: number, data: UpdateCategory): Promise<Category | null> => {
    const result = await db.update(category)
        .set({ ...data, updatedAt: new Date() })
        .where(and(eq(category.id, id), eq(category.organizationId, organizationId), isNull(category.deletedAt)))
        .returning()

    return result[0] || null
}

// Soft delete, the row stays for the audit trail
const remove = async (organizationId: number, id: number): Promise<boolean> => {
    const result = await db.update(category)
        .set({ deletedAt: new Date() })
        .where(and(eq(category.id, id), eq(category.organizationId, organizationId), isNull(category.deletedAt)))
        .returning({ id: category.id })

    return result.length > 0
}

export default {
    findByIdAndOrganizationId,
    findByIdsAndOrganizationId,
    findBySlug,
    findByName,
    query,
    countQuery,
    countByOrganizationId,
    create,
    createMany,
    update,
    remove
}
