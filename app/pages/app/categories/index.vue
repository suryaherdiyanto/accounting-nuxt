<script setup lang="ts">
import type { TableColumn } from '~/components/AppTable.vue'
import type { CategoryFormData } from '~/components/forms/CategoryForm.vue'

const config = useRuntimeConfig()
useHead({ title: config.public.appName + ' - Kategori' })

const PER_PAGE = 15
const toast = useToast()

const columns: TableColumn[] = [
    { key: 'name', label: 'Nama Kategori' },
    { key: 'slug', label: 'Slug' },
    { key: 'description', label: 'Deskripsi' },
    { key: 'actions', label: 'Aksi', class: 'w-32 text-center' },
]

/* List, the state lives in the URL query */
const { page, search, setSearch, clampPage } = useListQuery()

const { data, status, refresh } = await useFetch('/api/categories', {
    query: computed(() => ({
        page: page.value,
        per_page: PER_PAGE,
        search: search.value || undefined,
    })),
})

// Client only, the URL can't be changed while server rendering
onMounted(() => {
    watch(data, (value) => { if (value) clampPage(value.totalPages) }, { immediate: true })
})

type Category = NonNullable<typeof data.value>['items'][number]

/* Actions */
const fetching = ref(false)

// The list may be stale, get the current record before acting on it
async function fetchCategory(row: Category): Promise<Category | null> {
    fetching.value = true

    try {
        return await $fetch<Category>(`/api/categories/${row.id}`)
    } catch (error: any) {
        toast.error(error?.data?.message ?? 'Terjadi kesalahan, silakan coba lagi')
        // e.g. the record was deleted elsewhere
        await refresh()
        return null
    } finally {
        fetching.value = false
    }
}

/* View */
const viewing = ref<Category | null>(null)
const viewOpen = computed({
    get: () => viewing.value !== null,
    set: (value) => { if (!value) viewing.value = null },
})

async function openView(row: Category) {
    viewing.value = await fetchCategory(row)
}

/* Create / edit */
const emptyForm = (): CategoryFormData => ({ name: '', slug: '', description: '' })

const formOpen = ref(false)
const editingId = ref<string | null>(null)
const form = ref<CategoryFormData>(emptyForm())
const formErrors = ref<Record<string, string>>({})
const saving = ref(false)

function openCreate() {
    editingId.value = null
    form.value = emptyForm()
    formErrors.value = {}
    formOpen.value = true
}

async function openEdit(row: Category) {
    const category = await fetchCategory(row)
    if (!category) return

    editingId.value = category.id
    form.value = { name: category.name, slug: category.slug, description: category.description ?? '' }
    formErrors.value = {}
    formOpen.value = true
}

async function save() {
    saving.value = true
    formErrors.value = {}

    try {
        if (editingId.value === null) {
            await $fetch('/api/categories', { method: 'POST', body: form.value })
        } else {
            await $fetch(`/api/categories/${editingId.value}`, { method: 'PUT', body: form.value })
        }

        toast.success(editingId.value === null ? 'Kategori berhasil ditambahkan' : 'Kategori berhasil diperbarui')
        formOpen.value = false
        await refresh()
    } catch (error: any) {
        const errors = error?.data?.data?.errors
        if (errors) formErrors.value = errors
        else toast.error(error?.data?.message ?? 'Terjadi kesalahan, silakan coba lagi')
    } finally {
        saving.value = false
    }
}

/* Delete */
const deleting = ref<Category | null>(null)
const deleteOpen = computed({
    get: () => deleting.value !== null,
    set: (value) => { if (!value) deleting.value = null },
})
const removing = ref(false)

async function openDelete(row: Category) {
    deleting.value = await fetchCategory(row)
}

async function remove() {
    if (!deleting.value) return
    removing.value = true

    try {
        await $fetch(`/api/categories/${deleting.value.id}`, { method: 'DELETE' })
        toast.success('Kategori berhasil dihapus')
        deleting.value = null

        // If this was the last row of the last page, clampPage steps back
        await refresh()
    } catch (error: any) {
        toast.error(error?.data?.message ?? 'Terjadi kesalahan, silakan coba lagi')
    } finally {
        removing.value = false
    }
}
</script>

<template>
    <AppPageTitle text="Kategori" />
    <AppBreadcrumb :items="[{ label: 'Manajemen' }, { label: 'Kategori' }]" />

    <AppCard title="Kategori">
        <template #action>
            <AppButton size="sm" @click="openCreate">
                <i class="iconify lucide--plus size-4"></i>
                Tambah Kategori
            </AppButton>
        </template>

        <div class="text-default-700">
            <AppTable
                :columns="columns"
                :rows="data?.items ?? []"
                :search="search"
                :loading="status === 'pending' && !data"
                search-placeholder="Cari nama kategori..."
                @search="setSearch"
            >
                <template #cell-description="{ row }">{{ row.description || '-' }}</template>

                <template #cell-actions="{ row }">
                    <div class="flex items-center justify-center gap-1">
                        <AppActionButton icon="iconify lucide--eye" label="Lihat" :disabled="fetching" @click="openView(row)" />
                        <AppActionButton icon="iconify lucide--pencil" label="Ubah" :disabled="fetching" @click="openEdit(row)" />
                        <AppActionButton icon="iconify lucide--trash-2" label="Hapus" variant="danger" :disabled="fetching" @click="openDelete(row)" />
                    </div>
                </template>
            </AppTable>

            <AppPagination v-model:page="page" :total="data?.total ?? 0" :total-pages="data?.totalPages ?? 0" :per-page="PER_PAGE" />
        </div>
    </AppCard>

    <!-- View -->
    <AppModal v-model="viewOpen" title="Detail Kategori">
        <dl v-if="viewing" class="grid grid-cols-3 gap-x-4 gap-y-3 text-sm">
            <dt class="text-default-500">Nama Kategori</dt>
            <dd class="col-span-2 font-medium text-default-800">{{ viewing.name }}</dd>

            <dt class="text-default-500">Slug</dt>
            <dd class="col-span-2 text-default-800">{{ viewing.slug }}</dd>

            <dt class="text-default-500">Deskripsi</dt>
            <dd class="col-span-2 whitespace-pre-line break-words text-default-800">{{ viewing.description || '-' }}</dd>
        </dl>

        <template #footer>
            <AppButton soft variant="secondary" @click="viewOpen = false">Tutup</AppButton>
        </template>
    </AppModal>

    <!-- Create / edit -->
    <AppModal v-model="formOpen" :title="editingId === null ? 'Tambah Kategori' : 'Ubah Kategori'" :persistent="saving">
        <CategoryForm id="category-form" v-model="form" :errors="formErrors" @submit="save" />

        <template #footer>
            <AppButton soft variant="secondary" :disabled="saving" @click="formOpen = false">Batal</AppButton>
            <AppButton type="submit" form="category-form" :disabled="saving">{{ saving ? 'Menyimpan...' : 'Simpan' }}</AppButton>
        </template>
    </AppModal>

    <!-- Delete -->
    <AppModal v-model="deleteOpen" title="Hapus Kategori" size="sm" :persistent="removing">
        <p class="text-default-700">
            Yakin ingin menghapus kategori <span class="font-semibold">{{ deleting?.name }}</span>?
        </p>

        <template #footer>
            <AppButton soft variant="secondary" :disabled="removing" @click="deleteOpen = false">Batal</AppButton>
            <AppButton variant="danger" :disabled="removing" @click="remove">{{ removing ? 'Menghapus...' : 'Hapus' }}</AppButton>
        </template>
    </AppModal>
</template>
