import { and, eq, ilike, isNull, or } from "drizzle-orm";
import { db } from "../database";
import { customers, Customer, NewCustomer } from "../database/schema";

export type CustomerQuery = {
    // Matches the name, phone or email
    search?: string,
    limit: number,
    offset: number
}

// The wildcards of LIKE are escaped to match them literally
const toPattern = (search = '') => `%${search.replace(/[\\%_]/g, '\\$&')}%`

// Scoped to the organization and ignores soft-deleted rows
const findByIdAndOrganizationId = async (organizationId: number, id: number): Promise<Customer | null> => {
    const result = await db.query.customers.findFirst({
        where: {
            id: id,
            organizationId: organizationId,
            deleted_at: { isNull: true }
        }
    })

    return result || null
}

const query = async (organizationId: number, query: CustomerQuery): Promise<Customer[]> => {
    const pattern = toPattern(query.search)

    return await db.query.customers.findMany({
        where: {
            organizationId: organizationId,
            deleted_at: { isNull: true },
            OR: [
                { name: { ilike: pattern } },
                { phone: { ilike: pattern } },
                { email: { ilike: pattern } }
            ]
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

const countQuery = async (organizationId: number, query: CustomerQuery): Promise<number> => {
    const pattern = toPattern(query.search)

    return await db.$count(customers, and(
        eq(customers.organizationId, organizationId),
        isNull(customers.deleted_at),
        or(ilike(customers.name, pattern), ilike(customers.phone, pattern), ilike(customers.email, pattern))
    ))
}

type CustomerData = Pick<NewCustomer, "name" | "phone" | "email" | "address">

// organizationId comes from the `organizationId` argument, so callers don't pass it in the data
const create = async (organizationId: number, data: CustomerData): Promise<Customer | null> => {
    const result = await db.insert(customers).values({ ...data, organizationId }).returning()

    return result[0] || null
}

const update = async (organizationId: number, id: number, data: Partial<CustomerData>): Promise<Customer | null> => {
    const result = await db.update(customers)
        .set({ ...data, updated_at: new Date() })
        .where(and(eq(customers.id, id), eq(customers.organizationId, organizationId), isNull(customers.deleted_at)))
        .returning()

    return result[0] || null
}

// Soft delete, the row stays for the audit trail
const remove = async (organizationId: number, id: number): Promise<boolean> => {
    const result = await db.update(customers)
        .set({ deleted_at: new Date() })
        .where(and(eq(customers.id, id), eq(customers.organizationId, organizationId), isNull(customers.deleted_at)))
        .returning({ id: customers.id })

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
