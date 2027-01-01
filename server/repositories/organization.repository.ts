import { and, asc, eq, getTableColumns, isNull, ne } from "drizzle-orm";
import { db } from "../database";
import { Country, Currency, NewOrganization, Organization, organizations, usersOrganizations } from "../database/schema";

export type OrganizationWithRelations = Organization & {
    country: Country | null,
    currency: Currency | null
}

const findById = async (id: number): Promise<OrganizationWithRelations | null> => {
    const result = await db.query.organizations.findFirst({
        where: {
            id: id,
            deletedAt: { isNull: true }
        },
        with: {
            country: true,
            currency: true
        }
    })

    return result || null
}

const isMember = async (userId: number, id: number): Promise<boolean> => {
    const result = await db.query.usersOrganizations.findFirst({
        where: {
            userId: userId,
            organizationId: id
        }
    })

    return !!result
}

const getOwned = async (userId: number): Promise<Organization[]> => {
    return await db.query.organizations.findMany({
        where: {
            userId: userId,
            deletedAt: { isNull: true }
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
        .innerJoin(usersOrganizations, eq(usersOrganizations.organizationId, organizations.id))
        .where(and(
            eq(usersOrganizations.userId, userId),
            ne(organizations.userId, userId),
            isNull(organizations.deletedAt)
        ))
        .orderBy(asc(organizations.name), asc(organizations.id))
}

// userId comes from the `userId` argument, so callers don't pass it in the data
const create = async (userId: number, data: Omit<NewOrganization, "userId">): Promise<Organization | null> => {
    const result = await db.insert(organizations).values({ ...data, userId: userId }).returning()

    return result[0] || null
}

type UpdateOrganization = Partial<Omit<NewOrganization, "id" | "userId" | "createdAt" | "deletedAt">>

// Only for the owner, members can't change the organization itself
const update = async (userId: number, id: number, data: UpdateOrganization): Promise<Organization | null> => {
    const result = await db.update(organizations)
        .set({ ...data, updatedAt: new Date() })
        .where(and(eq(organizations.id, id), eq(organizations.userId, userId), isNull(organizations.deletedAt)))
        .returning()

    return result[0] || null
}

// Soft delete, the row and the data of the organization stay
const softDelete = async (userId: number, id: number): Promise<boolean> => {
    const result = await db.update(organizations)
        .set({ deletedAt: new Date() })
        .where(and(eq(organizations.id, id), eq(organizations.userId, userId), isNull(organizations.deletedAt)))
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
