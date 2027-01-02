import { IMAGE_EXTENSIONS } from "../../shared/upload";
import type { FileManager } from "../database/schema";
import categoryRepo from "../repositories/category.repository";
import fileManagerRepo from "../repositories/filemanager.repository";
import productRepo, { type ProductFilterable, type ProductWithRelations } from "../repositories/product.repository";
import { isPhysicalProduct } from "../../shared/types/product";
import { ProductInput, productSchema, nonPhysicalProductSchema, sortableColumns } from "../schemas/product";
import { PaginatedResults } from "../types/paginate";
import { SortOrder } from "../types/sort";
import { NotFoundError, ValidationError } from "../utils/errors";

const parseInput = (input: unknown): ProductInput => {
    const type = (input as { productType?: unknown } | null)?.productType
    const result = (isPhysicalProduct(type) ? productSchema : nonPhysicalProductSchema).safeParse(input)

    if (!result.success) {
        throw ValidationError.fromZod(result.error)
    }

    return result.data
}

// Rounded, 19.99 * 100 is 1998.9999999999998
const toIso = (price: number) => Math.round(price * 100)

const toRow = ({ productType, file_id, category_ids, ...data }: ProductInput) => ({
    ...data,
    productType: productType,
    filemanagerId: file_id,
    costPriceIso: data.costPrice === null ? null : toIso(data.costPrice),
    sellingPriceIso: toIso(data.sellingPrice),
})

// Checks what depends on other records, and returns the image and categories of the product
const assertValid = async (organizationId: number, { file_id, category_ids }: ProductInput): Promise<Pick<ProductWithRelations, "file" | "categories">> => {
    const [file, categories] = await Promise.all([
        file_id === null ? null : fileManagerRepo.findByIdAndOrganizationId(organizationId, file_id),
        category_ids.length ? categoryRepo.findByIdsAndOrganizationId(organizationId, category_ids) : [],
    ])
    const errors: Record<string, string> = {}

    // A file of another organization is reported the same way as one that doesn't exist
    if (file_id !== null && !file) errors.file_id = "errors.product.file_id.notFound"
    if (file && !IMAGE_EXTENSIONS.includes(file.extension)) errors.file_id = "errors.product.file_id.notImage"

    // Same as the file, also when it is deleted
    if (categories.length !== category_ids.length) errors.category_ids = "errors.product.category_ids.notFound"

    if (Object.keys(errors).length) throw new ValidationError(errors)

    return { file, categories }
}

type PaginateOptions = ProductFilterable & {
    search?: string,
    sort?: { column: string, direction: SortOrder }
}

const paginate = async (organizationId: number, page: number, perPage: number, options: PaginateOptions = {}): Promise<PaginatedResults<ProductWithRelations>> => {
    if (page < 1 || perPage < 1) {
        throw new Error("page or perPage must be greater than 0")
    }

    const { sort } = options

    if (sort && !(sortableColumns as readonly string[]).includes(sort.column)) {
        throw new Error(`Kolom ${sort.column} tidak dapat diurutkan`)
    }

    const query = {
        limit: perPage,
        offset: (page - 1) * perPage,
        search: options.search ? { name: options.search } : undefined,
        filter: { categoryIds: options.categoryIds, productType: options.productType },
        sort: sort ? { [sort.column]: sort.direction } : undefined,
    }

    const total = await productRepo.countQuery(organizationId, query)
    const maxPage = Math.ceil(total / perPage)

    return {
        total: total,
        totalPages: maxPage,
        firstPage: 1,
        lastPage: maxPage,
        perPage: perPage,
        items: await productRepo.query(organizationId, query)
    }
}

const findByIdAndOrganizationId = async (organizationId: number, id: number) => {
    return await productRepo.findByIdAndOrganizationId(organizationId, id)
}

const create = async (organizationId: number, input: unknown): Promise<ProductWithRelations> => {
    const data = parseInput(input)
    const relations = await assertValid(organizationId, data)

    const product = await productRepo.create(organizationId, toRow(data), data.category_ids)
    if (!product) throw new Error("Gagal menyimpan produk")

    return { ...product, ...relations }
}

const update = async (organizationId: number, id: number, input: unknown): Promise<ProductWithRelations> => {
    const data = parseInput(input)

    if (!await productRepo.findByIdAndOrganizationId(organizationId, id)) throw new NotFoundError("errors.product.notFound")
    const relations = await assertValid(organizationId, data)

    const product = await productRepo.update(organizationId, id, toRow(data), data.category_ids)
    if (!product) throw new NotFoundError("errors.product.notFound")

    return { ...product, ...relations }
}

const remove = async (organizationId: number, id: number): Promise<void> => {
    if (!await productRepo.remove(organizationId, id)) throw new NotFoundError("errors.product.notFound")
}

export default {
    paginate,
    findByIdAndOrganizationId,
    create,
    update,
    remove
}
