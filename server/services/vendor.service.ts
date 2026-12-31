import { Vendor } from "../database/schema";
import vendorRepo from "../repositories/vendor.repository";
import { VendorInput, vendorSchema } from "../schemas/vendor";
import { PaginatedResults } from "../types/paginate";
import { NotFoundError, ValidationError } from "../utils/errors";

const parseInput = (input: unknown): VendorInput => {
    const result = vendorSchema.safeParse(input)

    if (!result.success) {
        throw ValidationError.fromZod(result.error)
    }

    return result.data
}

const paginate = async (organizationId: number, page: number, perPage: number, options: { search?: string } = {}): Promise<PaginatedResults<Vendor>> => {
    if (page < 1 || perPage < 1) {
        throw new Error("page or perPage must be greater than 0")
    }

    const query = {
        limit: perPage,
        offset: (page - 1) * perPage,
        // The one keyword matches any of these
        search: options.search ? { name: options.search, phone: options.search, email: options.search } : undefined,
    }

    const total = await vendorRepo.countQuery(organizationId, query)
    const maxPage = Math.ceil(total / perPage)

    return {
        total: total,
        totalPages: maxPage,
        firstPage: 1,
        lastPage: maxPage,
        perPage: perPage,
        items: await vendorRepo.query(organizationId, query)
    }
}

const findByIdAndOrganizationId = async (organizationId: number, id: number) => {
    return await vendorRepo.findByIdAndOrganizationId(organizationId, id)
}

const create = async (organizationId: number, input: unknown): Promise<Vendor> => {
    const vendor = await vendorRepo.create(organizationId, parseInput(input))
    if (!vendor) throw new Error("Gagal menyimpan vendor")

    return vendor
}

const update = async (organizationId: number, id: number, input: unknown): Promise<Vendor> => {
    const vendor = await vendorRepo.update(organizationId, id, parseInput(input))
    if (!vendor) throw new NotFoundError("errors.vendor.notFound")

    return vendor
}

const remove = async (organizationId: number, id: number): Promise<void> => {
    if (!await vendorRepo.remove(organizationId, id)) throw new NotFoundError("errors.vendor.notFound")
}

export default {
    paginate,
    findByIdAndOrganizationId,
    create,
    update,
    remove
}
