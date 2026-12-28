import { slugify } from "../../shared/slug";
import { Category } from "../database/schema";
import categoryRepo from "../repositories/category.repository";
import { CategoryInput, categorySchema } from "../schemas/category";
import { PaginatedResults } from "../types/paginate";
import { NotFoundError, ValidationError } from "../utils/errors";

const parseInput = (input: unknown): CategoryInput & { slug: string } => {
    const result = categorySchema.safeParse(input)

    if (!result.success) {
        const errors: Record<string, string> = {}
        for (const issue of result.error.issues) {
            const field = String(issue.path[0] ?? "form")
            // keep the first message per field
            errors[field] ??= issue.message
        }
        throw new ValidationError(errors)
    }

    // A custom slug is normalized the same way as one derived from the name
    const slug = slugify(result.data.slug || result.data.name)
    if (!slug) {
        throw new ValidationError(result.data.slug
            ? { slug: "Slug harus mengandung huruf atau angka" }
            : { name: "Nama kategori harus mengandung huruf atau angka" })
    }

    return { ...result.data, slug }
}

const assertAvailable = async (organizationId: number, { name, slug }: { name: string, slug: string }, ignoreId?: number) => {
    const [sameName, sameSlug] = await Promise.all([
        categoryRepo.findByName(organizationId, name),
        categoryRepo.findBySlug(organizationId, slug),
    ])
    const errors: Record<string, string> = {}

    if (sameName && sameName.id !== ignoreId) errors.name = "Nama kategori sudah digunakan"
    if (sameSlug && sameSlug.id !== ignoreId) errors.slug = "Slug sudah digunakan"

    if (Object.keys(errors).length) throw new ValidationError(errors)
}

export const initialCategories: Pick<Category, "name" | "slug" | "description">[] = [
    { name: "Barang Dagang", description: "Produk yang dibeli untuk dijual kembali" },
    { name: "Bahan Baku", description: "Bahan yang diolah menjadi produk jadi" },
    { name: "Barang Jadi", description: "Hasil produksi yang siap dijual" },
    { name: "Jasa", description: "Layanan yang ditagihkan kepada pelanggan" },
    { name: "Perlengkapan Kantor", description: "Alat tulis dan kebutuhan operasional kantor" },
    { name: "Peralatan", description: "Aset pendukung usaha dengan masa pakai panjang" },
    { name: "Lain-lain", description: "Produk yang tidak termasuk kategori lainnya" },
].map(category => ({ ...category, slug: slugify(category.name) }))

const paginate = async (organizationId: number, page: number, perPage: number, options: { search?: string } = {}): Promise<PaginatedResults<Category>> => {
    if (page < 1 || perPage < 1) {
        throw new Error("page or perPage must be greater than 0")
    }

    const query = {
        limit: perPage,
        offset: (page - 1) * perPage,
        search: options.search ? { name: options.search } : undefined,
    }

    const total = await categoryRepo.countQuery(organizationId, query)
    const maxPage = Math.ceil(total / perPage)

    return {
        total: total,
        totalPages: maxPage,
        firstPage: 1,
        lastPage: maxPage,
        perPage: perPage,
        items: await categoryRepo.query(organizationId, query)
    }
}

const findByIdAndOrganizationId = async (organizationId: number, id: number) => {
    return await categoryRepo.findByIdAndOrganizationId(organizationId, id)
}

const create = async (organizationId: number, input: unknown): Promise<Category> => {
    const data = parseInput(input)
    await assertAvailable(organizationId, data)

    const category = await categoryRepo.create(organizationId, data)
    if (!category) throw new Error("Gagal menyimpan kategori")

    return category
}

const update = async (organizationId: number, id: number, input: unknown): Promise<Category> => {
    const data = parseInput(input)

    if (!await categoryRepo.findByIdAndOrganizationId(organizationId, id)) throw new NotFoundError("Kategori tidak ditemukan")
    await assertAvailable(organizationId, data, id)

    const category = await categoryRepo.update(organizationId, id, data)
    if (!category) throw new NotFoundError("Kategori tidak ditemukan")

    return category
}

const remove = async (organizationId: number, id: number): Promise<void> => {
    if (!await categoryRepo.remove(organizationId, id)) throw new NotFoundError("Kategori tidak ditemukan")
}

export default {
    initialCategories,
    paginate,
    findByIdAndOrganizationId,
    create,
    update,
    remove
}
