import { and, asc, eq, getTableColumns, isNull, ne } from "drizzle-orm";
import { db } from "../database";
import { NewOrganization, Organization, organizations, usersOrganizations } from "../database/schema";

const findById = async (id: number): Promise<Organization | null> => {
    const result = await db.query.organizations.findFirst({
        where: {
            id: id,
            deleted_at: { isNull: true }
        }
    })

    return result || null
}

const isMember = async (userId: number, id: number): Promise<boolean> => {
    const result = await db.query.usersOrganizations.findFirst({
        where: {
            user_id: userId,
            organization_id: id
        }
    })

    return !!result
}

const getOwned = async (userId: number): Promise<Organization[]> => {
    return await db.query.organizations.findMany({
        where: {
            user_id: userId,
            deleted_at: { isNull: true }
        },
        orderBy: {
            name: "asc",
            id: "asc"
        }
    })
}

// Without the owned ones, in case the owner is also stored as a member
const getJoined = async (userId: number): Promise<Organization[]> => {
    return await db.select(getTableColumns(organizations))
        .from(organizations)
        .innerJoin(usersOrganizations, eq(usersOrganizations.organization_id, organizations.id))
        .where(and(
            eq(usersOrganizations.user_id, userId),
            ne(organizations.user_id, userId),
            isNull(organizations.deleted_at)
        ))
        .orderBy(asc(organizations.name), asc(organizations.id))
}

// user_id comes from the `userId` argument, so callers don't pass it in the data
const create = async (userId: number, data: Omit<NewOrganization, "user_id">): Promise<Organization | null> => {
    const result = await db.insert(organizations).values({ ...data, user_id: userId }).returning()

    return result[0] || null
}

type UpdateOrganization = Partial<Omit<NewOrganization, "id" | "user_id" | "created_at" | "deleted_at">>

// Only for the owner, members can't change the organization itself
const update = async (userId: number, id: number, data: UpdateOrganization): Promise<Organization | null> => {
    const result = await db.update(organizations)
        .set({ ...data, updated_at: new Date() })
        .where(and(eq(organizations.id, id), eq(organizations.user_id, userId), isNull(organizations.deleted_at)))
        .returning()

    return result[0] || null
}

// Soft delete, the row and the data of the organization stay
const softDelete = async (userId: number, id: number): Promise<boolean> => {
    const result = await db.update(organizations)
        .set({ deleted_at: new Date() })
        .where(and(eq(organizations.id, id), eq(organizations.user_id, userId), isNull(organizations.deleted_at)))
        .returning({ id: organizations.id })

    return result.length > 0
}

export default {
    findById,
    isMember,
    getOwned,
    getJoined,
    create,
    update,
    softDelete
}
