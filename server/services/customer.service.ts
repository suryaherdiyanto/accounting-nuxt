import { Customer } from "../database/schema";
import customerRepo from "../repositories/customer.repository";
import { CustomerInput, customerSchema } from "../schemas/customer";
import { PaginatedResults } from "../types/paginate";
import { NotFoundError, ValidationError } from "../utils/errors";

const parseInput = (input: unknown): CustomerInput => {
    const result = customerSchema.safeParse(input)

    if (!result.success) {
        throw ValidationError.fromZod(result.error)
    }

    return result.data
}

const paginate = async (organizationId: number, page: number, perPage: number, options: { search?: string } = {}): Promise<PaginatedResults<Customer>> => {
    if (page < 1 || perPage < 1) {
        throw new Error("page or perPage must be greater than 0")
    }

    const query = {
        limit: perPage,
        offset: (page - 1) * perPage,
        // The one keyword matches any of these
        search: options.search ? { name: options.search, phone: options.search, email: options.search } : undefined,
    }

    const total = await customerRepo.countQuery(organizationId, query)
    const maxPage = Math.ceil(total / perPage)

    return {
        total: total,
        totalPages: maxPage,
        firstPage: 1,
        lastPage: maxPage,
        perPage: perPage,
        items: await customerRepo.query(organizationId, query)
    }
}

const findByIdAndOrganizationId = async (organizationId: number, id: number) => {
    return await customerRepo.findByIdAndOrganizationId(organizationId, id)
}

const create = async (organizationId: number, input: unknown): Promise<Customer> => {
    const customer = await customerRepo.create(organizationId, parseInput(input))
    if (!customer) throw new Error("Gagal menyimpan customer")

    return customer
}

const update = async (organizationId: number, id: number, input: unknown): Promise<Customer> => {
    const customer = await customerRepo.update(organizationId, id, parseInput(input))
    if (!customer) throw new NotFoundError("errors.customer.notFound")

    return customer
}

const remove = async (organizationId: number, id: number): Promise<void> => {
    if (!await customerRepo.remove(organizationId, id)) throw new NotFoundError("errors.customer.notFound")
}

export default {
    paginate,
    findByIdAndOrganizationId,
    create,
    update,
    remove
}
