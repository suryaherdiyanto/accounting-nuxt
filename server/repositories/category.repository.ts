import { and, eq, ilike, isNull } from "drizzle-orm";
import { db } from "../database";
import { category, Category, NewCategory } from "../database/schema";

export type CategorySearchable = {
    name?: string,
}

export type CategoryQuery = {
    search?: CategorySearchable,
    limit: number,
    offset: number
}

// Scoped to the owner and ignores soft-deleted rows
const findByIdAndUserId = async (userId: number, id: number): Promise<Category | null> => {
    const result = await db.query.category.findFirst({
        where: {
            id: id,
            userId: userId,
            deletedAt: { isNull: true }
        }
    })

    return result || null
}

const findBySlug = async (userId: number, slug: string): Promise<Category | null> => {
    const result = await db.query.category.findFirst({
        where: {
            userId: userId,
            slug: slug,
            deletedAt: { isNull: true }
        }
    })

    return result || null
}

// Case insensitive, the wildcards of LIKE are escaped to match them literally
const findByName = async (userId: number, name: string): Promise<Category | null> => {
    const result = await db.query.category.findFirst({
        where: {
            userId: userId,
            name: { ilike: name.replace(/[\\%_]/g, '\\$&') },
            deletedAt: { isNull: true }
        }
    })

    return result || null
}

const query = async (userId: number, query: CategoryQuery): Promise<Category[]> => {
    return await db.query.category.findMany({
        where: {
            userId: userId,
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

const countQuery = async (userId: number, query: CategoryQuery): Promise<number> => {
    return await db.$count(category, and(
        eq(category.userId, userId),
        isNull(category.deletedAt),
        ilike(category.name, `%${query.search?.name || ''}%`)
    ))
}

const countByUserId = async (userId: number): Promise<number> => {
    return await db.$count(category, and(eq(category.userId, userId), isNull(category.deletedAt)))
}

// userId comes from the `userId` argument, so callers don't pass it in the data
const create = async (userId: number, data: Omit<NewCategory, "userId">): Promise<Category | null> => {
    const result = await db.insert(category).values({ ...data, userId }).returning()

    return result[0] || null
}

const createMany = async (userId: number, data: Omit<NewCategory, "userId">[]) => {
    await db.insert(category).values(data.map(item => ({ ...item, userId })))
}

type UpdateCategory = Partial<Pick<NewCategory, "name" | "slug" | "description">>

const update = async (userId: number, id: number, data: UpdateCategory): Promise<Category | null> => {
    const result = await db.update(category)
        .set({ ...data, updatedAt: new Date() })
        .where(and(eq(category.id, id), eq(category.userId, userId), isNull(category.deletedAt)))
        .returning()

    return result[0] || null
}

// Soft delete, the row stays for the audit trail
const remove = async (userId: number, id: number): Promise<boolean> => {
    const result = await db.update(category)
        .set({ deletedAt: new Date() })
        .where(and(eq(category.id, id), eq(category.userId, userId), isNull(category.deletedAt)))
        .returning({ id: category.id })

    return result.length > 0
}

export default {
    findByIdAndUserId,
    findBySlug,
    findByName,
    query,
    countQuery,
    countByUserId,
    create,
    createMany,
    update,
    remove
}
