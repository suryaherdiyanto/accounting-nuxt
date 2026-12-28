<script setup lang="ts">
const config = useRuntimeConfig()
useHead({ title: config.public.appName + ' - Pilih Organisasi' })

const columns: TableColumn[] = [
    { key: 'name', label: 'Nama Organisasi' },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Nomor Telepon' },
    { key: 'actions', label: 'Aksi', class: 'w-32 text-center' },
]

const toast = useToast()
const { $csrfFetch } = useNuxtApp()
const { organization: current } = useOrganization()

const { data, status, refresh } = await useFetch('/api/organizations')

type Organization = NonNullable<typeof data.value>['owned'][number]

const tables = computed(() => [
    { title: 'Organisasi Saya', owned: true, rows: data.value?.owned ?? [], emptyText: 'Anda belum memiliki organisasi' },
    { title: 'Organisasi sebagai Anggota', owned: false, rows: data.value?.joined ?? [], emptyText: 'Anda belum menjadi anggota organisasi lain' },
])

/* Delete */
const fetching = ref(false)
const deleting = ref<Pick<Organization, 'id' | 'name'> | null>(null)
const deleteOpen = computed({
    get: () => deleting.value !== null,
    set: (value) => { if (!value) deleting.value = null },
})
const removing = ref(false)

// The list may be stale, get the current record before asking to delete it
async function openDelete(row: Organization) {
    fetching.value = true

    try {
        deleting.value = await $fetch<Organization>(`/api/organizations/${row.id}`)
    } catch (error: any) {
        toast.error(getErrorMessage(error))
        // e.g. the record was deleted elsewhere
        await refresh()
    } finally {
        fetching.value = false
    }
}

async function remove() {
    if (!deleting.value) return
    const { id } = deleting.value
    removing.value = true

    try {
        await $csrfFetch(`/api/organizations/${id}`, { method: 'DELETE' })
        // So going back to its pages checks the access again
        if (current.value?.id === id) current.value = null
        toast.success('Organisasi berhasil dihapus')
        deleting.value = null
        await refresh()
    } catch (error: any) {
        toast.error(getErrorMessage(error))
    } finally {
        removing.value = false
    }
}
</script>

<template>
    <div>
        <AppPageTitle text="Pilih Organisasi" />
        <AppBreadcrumb :items="[{ label: 'Organisasi' }, { label: 'Pilih Organisasi' }]" />

        <AppCard v-for="(table, index) in tables" :key="table.title" :title="table.title" class="mb-6">
            <template v-if="index === 0" #action>
                <NuxtLink to="/organizations/create" class="btn btn-sm bg-primary text-white">
                    <i class="iconify lucide--plus size-4"></i>
                    Buat Organisasi
                </NuxtLink>
            </template>

            <AppTable :columns="columns" :rows="table.rows" :searchable="false" :loading="status === 'pending' && !data" :empty-text="table.emptyText">
                <template #cell-email="{ row }">{{ row.email || '-' }}</template>
                <template #cell-phone="{ row }">{{ row.phone || '-' }}</template>
                <template #cell-actions="{ row }">
                    <div class="flex items-center justify-center gap-1">
                        <AppActionButton icon="iconify lucide--log-in" label="Buka" @click="navigateTo(`/app/${row.id}/dashboard`)" />
                        <template v-if="table.owned">
                            <AppActionButton icon="iconify lucide--pencil" label="Ubah" @click="navigateTo(`/organizations/${row.id}/edit`)" />
                            <AppActionButton icon="iconify lucide--trash-2" label="Hapus" variant="danger" :disabled="fetching" @click="openDelete(row)" />
                        </template>
                    </div>
                </template>
            </AppTable>
        </AppCard>

        <AppModal v-model="deleteOpen" title="Hapus Organisasi" size="sm" :persistent="removing">
            <p class="text-default-700">
                Yakin ingin menghapus organisasi <span class="font-semibold">{{ deleting?.name }}</span>?
                Anda dan semua anggotanya tidak dapat lagi membuka datanya.
            </p>

            <template #footer>
                <AppButton soft variant="secondary" :disabled="removing" @click="deleteOpen = false">Batal</AppButton>
                <AppButton variant="danger" :disabled="removing" @click="remove">{{ removing ? 'Menghapus...' : 'Hapus' }}</AppButton>
            </template>
        </AppModal>
    </div>
</template>
