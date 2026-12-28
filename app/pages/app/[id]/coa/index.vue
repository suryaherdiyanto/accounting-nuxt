<script setup lang="ts">
import type { CoaFormData } from '~/components/forms/CoaForm.vue'

const config = useRuntimeConfig()
useHead({ title: config.public.appName + ' - Lis Akun' })

const toast = useToast()
const { $csrfFetch } = useNuxtApp()
const { organization } = useOrganization()
// Fixed for as long as the page is open, switching organization opens a new page
const endpoint = `/api/organizations/${organization.value!.id}/coa` as const

const columns: TableColumn[] = [
    { key: 'code', label: 'Kode' },
    { key: 'name', label: 'Nama Akun' },
    { key: 'account_type', label: 'Tipe Akun' },
    // Must stay in sync with the sortable columns of coa.repository.ts
    { key: 'balance', label: 'Saldo', sortable: true, class: 'text-end' },
    { key: 'actions', label: 'Aksi', class: 'w-32 text-center' },
]

/* List, the state lives in the URL query */
const { listQuery, setSearch, setOrder } = useListQuery()

const { data, status, refresh } = await useFetch(endpoint, {
    query: computed(() => ({
        page: listQuery.page,
        per_page: listQuery.perPage,
        search: listQuery.search,
        sort: listQuery.sort?.column,
        order: listQuery.sort?.direction,
    })),
})

type Coa = NonNullable<typeof data.value>['items'][number]

/* Actions */
const fetching = ref(false)

// The list may be stale, get the current record before acting on it
async function fetchCoa(row: Coa): Promise<Coa | null> {
    fetching.value = true

    try {
        return await $fetch<Coa>(`${endpoint}/${row.id}`)
    } catch (error: any) {
        toast.error(getErrorMessage(error))
        // e.g. the record was deleted elsewhere
        await refresh()
        return null
    } finally {
        fetching.value = false
    }
}

/* View */
const viewing = ref<Coa | null>(null)
const viewOpen = computed({
    get: () => viewing.value !== null,
    set: (value) => { if (!value) viewing.value = null },
})

async function openView(row: Coa) {
    viewing.value = await fetchCoa(row)
}

/* Create / edit */
const emptyForm = (): CoaFormData => ({ code: '', name: '', account_type: '' })

const formOpen = ref(false)
const editingId = ref<string | null>(null)
const form = ref<CoaFormData>(emptyForm())
const formErrors = ref<Record<string, string>>({})
const saving = ref(false)

function openCreate() {
    editingId.value = null
    form.value = emptyForm()
    formErrors.value = {}
    formOpen.value = true
}

async function openEdit(row: Coa) {
    const coa = await fetchCoa(row)
    if (!coa) return

    editingId.value = coa.id
    form.value = { code: coa.code, name: coa.name, account_type: coa.account_type }
    formErrors.value = {}
    formOpen.value = true
}

async function save() {
    saving.value = true
    formErrors.value = {}

    try {
        if (editingId.value === null) {
            await $csrfFetch(endpoint, { method: 'POST', body: form.value })
        } else {
            await $csrfFetch(`${endpoint}/${editingId.value}`, { method: 'PUT', body: form.value })
        }

        toast.success(editingId.value === null ? 'Akun berhasil ditambahkan' : 'Akun berhasil diperbarui')
        formOpen.value = false
        await refresh()
    } catch (error: any) {
        const errors = error?.data?.data?.errors
        if (errors) formErrors.value = errors
        else toast.error(getErrorMessage(error))
    } finally {
        saving.value = false
    }
}

/* Delete */
const deleting = ref<Coa | null>(null)
const deleteOpen = computed({
    get: () => deleting.value !== null,
    set: (value) => { if (!value) deleting.value = null },
})
const removing = ref(false)

async function openDelete(row: Coa) {
    deleting.value = await fetchCoa(row)
}

async function remove() {
    if (!deleting.value) return
    removing.value = true

    try {
        await $csrfFetch(`${endpoint}/${deleting.value.id}`, { method: 'DELETE' })
        toast.success('Akun berhasil dihapus')
        deleting.value = null

        // If this was the last row of the last page, clampPage steps back
        await refresh()
    } catch (error: any) {
        toast.error(getErrorMessage(error))
    } finally {
        removing.value = false
    }
}
</script>

<template>
    <AppPageTitle text="Lis Akun" />
    <AppBreadcrumb :items="[{ label: 'Akunting' }, { label: 'Lis Akun' }]" />

    <AppCard title="Lis Akun">
        <template #action>
            <AppButton size="sm" @click="openCreate">
                <i class="iconify lucide--plus size-4"></i>
                Tambah Akun
            </AppButton>
        </template>

        <div class="text-default-700">
            <AppTable
                :columns="columns"
                :rows="data?.items ?? []"
                :search="listQuery?.search || undefined"
                :order="listQuery?.sort || null"
                :loading="status === 'pending' && !data"
                search-placeholder="Cari nama akun..."
                @search="setSearch"
                @order="setOrder"
            >
                <template #cell-account_type="{ row }">
                    <span :class="['inline-flex rounded px-2 py-0.5 text-xs font-medium', accountTypeBadges[row.account_type]]">
                        {{ accountTypeLabels[row.account_type] }}
                    </span>
                </template>

                <template #cell-balance="{ value }">{{ formatRupiah(value as number) }}</template>

                <template #cell-actions="{ row }">
                    <div class="flex items-center justify-center gap-1">
                        <AppActionButton icon="iconify lucide--eye" label="Lihat" :disabled="fetching" @click="openView(row)" />
                        <AppActionButton icon="iconify lucide--pencil" label="Ubah" :disabled="fetching" @click="openEdit(row)" />
                        <AppActionButton icon="iconify lucide--trash-2" label="Hapus" variant="danger" :disabled="fetching" @click="openDelete(row)" />
                    </div>
                </template>
            </AppTable>

            <AppPagination v-model:page="listQuery.page" :total="data?.total ?? 0" :total-pages="data?.totalPages ?? 0" :per-page="listQuery.perPage" />
        </div>
    </AppCard>

    <!-- View -->
    <AppModal v-model="viewOpen" title="Detail Akun">
        <dl v-if="viewing" class="grid grid-cols-3 gap-x-4 gap-y-3 text-sm">
            <dt class="text-default-500">Kode</dt>
            <dd class="col-span-2 font-medium text-default-800">{{ viewing.code }}</dd>

            <dt class="text-default-500">Nama Akun</dt>
            <dd class="col-span-2 font-medium text-default-800">{{ viewing.name }}</dd>

            <dt class="text-default-500">Tipe Akun</dt>
            <dd class="col-span-2">
                <span :class="['inline-flex rounded px-2 py-0.5 text-xs font-medium', accountTypeBadges[viewing.account_type]]">
                    {{ accountTypeLabels[viewing.account_type] }}
                </span>
            </dd>

            <dt class="text-default-500">Saldo</dt>
            <dd class="col-span-2 font-medium text-default-800">{{ formatRupiah(viewing.balance) }}</dd>

            <dt class="text-default-500">Dibuat</dt>
            <dd class="col-span-2 text-default-800">{{ formatDateTime(viewing.created_at) }}</dd>

            <dt class="text-default-500">Diperbarui</dt>
            <dd class="col-span-2 text-default-800">{{ formatDateTime(viewing.updated_at) }}</dd>
        </dl>

        <template #footer>
            <AppButton soft variant="secondary" @click="viewOpen = false">Tutup</AppButton>
        </template>
    </AppModal>

    <!-- Create / edit -->
    <AppModal v-model="formOpen" :title="editingId === null ? 'Tambah Akun' : 'Ubah Akun'" :persistent="saving">
        <CoaForm id="coa-form" v-model="form" :errors="formErrors" @submit="save" />

        <template #footer>
            <AppButton soft variant="secondary" :disabled="saving" @click="formOpen = false">Batal</AppButton>
            <AppButton type="submit" form="coa-form" :disabled="saving">{{ saving ? 'Menyimpan...' : 'Simpan' }}</AppButton>
        </template>
    </AppModal>

    <!-- Delete -->
    <AppModal v-model="deleteOpen" title="Hapus Akun" size="sm" :persistent="removing">
        <p class="text-default-700">
            Yakin ingin menghapus akun <span class="font-semibold">{{ deleting?.code }} - {{ deleting?.name }}</span>?
        </p>

        <template #footer>
            <AppButton soft variant="secondary" :disabled="removing" @click="deleteOpen = false">Batal</AppButton>
            <AppButton variant="danger" :disabled="removing" @click="remove">{{ removing ? 'Menghapus...' : 'Hapus' }}</AppButton>
        </template>
    </AppModal>
</template>
