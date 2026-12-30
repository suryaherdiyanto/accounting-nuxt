import { and, eq, ilike, isNull, or } from "drizzle-orm";
import { db } from "../database";
import { vendors, Vendor, NewVendor } from "../database/schema";

export type VendorQuery = {
    // Matches the name, phone or email
    search?: string,
    limit: number,
    offset: number
}

// The wildcards of LIKE are escaped to match them literally
const toPattern = (search = "") => `%${search.replace(/[\\%_]/g, '\\$&')}%`

// Scoped to the organization and ignores soft-deleted rows
const findByIdAndOrganizationId = async (organizationId: number, id: number): Promise<Vendor | null> => {
    const result = await db.query.vendors.findFirst({
        where: {
            id: id,
            organizationId: organizationId,
            deleted_at: { isNull: true }
        }
    })

    return result || null
}

const query = async (organizationId: number, query: VendorQuery): Promise<Vendor[]> => {
    const pattern = toPattern(query.search)

    return await db.query.vendors.findMany({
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

const countQuery = async (organizationId: number, query: VendorQuery): Promise<number> => {
    const pattern = toPattern(query.search)

    return await db.$count(vendors, and(
        eq(vendors.organizationId, organizationId),
        isNull(vendors.deleted_at),
        or(ilike(vendors.name, pattern), ilike(vendors.phone, pattern), ilike(vendors.email, pattern))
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
        .set({ ...data, updated_at: new Date() })
        .where(and(eq(vendors.id, id), eq(vendors.organizationId, organizationId), isNull(vendors.deleted_at)))
        .returning()

    return result[0] || null
}

// Soft delete, the row stays for the audit trail
const remove = async (organizationId: number, id: number): Promise<boolean> => {
    const result = await db.update(vendors)
        .set({ deleted_at: new Date() })
        .where(and(eq(vendors.id, id), eq(vendors.organizationId, organizationId), isNull(vendors.deleted_at)))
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
