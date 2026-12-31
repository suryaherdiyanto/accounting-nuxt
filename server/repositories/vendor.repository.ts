import { and, eq, ilike, isNull, or } from "drizzle-orm";
import { db } from "../database";
import { vendors, Vendor, NewVendor } from "../database/schema";
import { toFilters } from "../utils/search";

export type VendorSearchable = {
    name?: string,
    phone?: string,
    email?: string,
}

export type VendorQuery = {
    // Matches the name, phone or email
    search?: VendorSearchable,
    limit: number,
    offset: number
}

// Scoped to the organization and ignores soft-deleted rows
const findByIdAndOrganizationId = async (organizationId: number, id: number): Promise<Vendor | null> => {
    const result = await db.query.vendors.findFirst({
        where: {
            id: id,
            organizationId: organizationId,
            deletedAt: { isNull: true }
        }
    })

    return result || null
}

const query = async (organizationId: number, query: VendorQuery): Promise<Vendor[]> => {
    const filters = toFilters(query.search).map(([column, pattern]) => ({ [column]: { ilike: pattern } }))

    return await db.query.vendors.findMany({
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

const countQuery = async (organizationId: number, query: VendorQuery): Promise<number> => {
    const filters = toFilters(query.search).map(([column, pattern]) => ilike(vendors[column], pattern))

    return await db.$count(vendors, and(
        eq(vendors.organizationId, organizationId),
        isNull(vendors.deletedAt),
        or(...filters)
    ))
}

type VendorData = Pick<NewVendor, "name" | "phone" | "email" | "address">

// organizationId comes from the `organizationId` argument, so callers don't pass it in the data
const create = async (organizationId: number, data: VendorData): Promise<Vendor | null> => {
    const result = await db.insert(vendors).values({ ...data, organizationId }).returning()

    return result[0] || null
}

const update = async (organizationId: number, id: number, data: Partial<VendorData>): Promise<Vendor | null> => {
    const result = await db.update(vendors)
        .set({ ...data, updatedAt: new Date() })
        .where(and(eq(vendors.id, id), eq(vendors.organizationId, organizationId), isNull(vendors.deletedAt)))
        .returning()

    return result[0] || null
}

// Soft delete, the row stays for the audit trail
const remove = async (organizationId: number, id: number): Promise<boolean> => {
    const result = await db.update(vendors)
        .set({ deletedAt: new Date() })
        .where(and(eq(vendors.id, id), eq(vendors.organizationId, organizationId), isNull(vendors.deletedAt)))
        .returning({ id: vendors.id })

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
