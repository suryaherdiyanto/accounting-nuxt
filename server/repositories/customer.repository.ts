import { and, eq, ilike, isNull, or } from "drizzle-orm";
import { db } from "../database";
import { customers, Customer, NewCustomer } from "../database/schema";

export type CustomerSearchable = {
    name?: string,
    phone?: string,
    email?: string,
}

export type CustomerQuery = {
    // Matches the name, phone or email
    search?: CustomerSearchable,
    limit: number,
    offset: number
}

// The wildcards of LIKE are escaped to match them literally
const toPattern = (search: string) => `%${search.replace(/[\\%_]/g, '\\$&')}%`

// Only the filled in fields are searched, without any there's no filter at all
const toFilters = (search: CustomerSearchable = {}) => Object.entries(search)
    .filter(([, value]) => value)
    .map(([column, value]) => [column as keyof CustomerSearchable, toPattern(value)] as const)

// Scoped to the organization and ignores soft-deleted rows
const findByIdAndOrganizationId = async (organizationId: number, id: number): Promise<Customer | null> => {
    const result = await db.query.customers.findFirst({
        where: {
            id: id,
            organizationId: organizationId,
            deletedAt: { isNull: true }
        }
    })

    return result || null
}

const query = async (organizationId: number, query: CustomerQuery): Promise<Customer[]> => {
    const filters = toFilters(query.search).map(([column, pattern]) => ({ [column]: { ilike: pattern } }))

    return await db.query.customers.findMany({
        where: {
            organizationId: organizationId,
            deletedAt: { isNull: true },
            ...(filters.length > 0 && { OR: filters })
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
    const filters = toFilters(query.search).map(([column, pattern]) => ilike(customers[column], pattern))

    return await db.$count(customers, and(
        eq(customers.organizationId, organizationId),
        isNull(customers.deletedAt),
        or(...filters)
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
        .set({ ...data, updatedAt: new Date() })
        .where(and(eq(customers.id, id), eq(customers.organizationId, organizationId), isNull(customers.deletedAt)))
        .returning()

    return result[0] || null
}

// Soft delete, the row stays for the audit trail
const remove = async (organizationId: number, id: number): Promise<boolean> => {
    const result = await db.update(customers)
        .set({ deletedAt: new Date() })
        .where(and(eq(customers.id, id), eq(customers.organizationId, organizationId), isNull(customers.deletedAt)))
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
