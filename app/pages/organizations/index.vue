<script setup lang="ts">
const { t } = useI18n()
const getErrorMessage = useErrorMessage()
const config = useRuntimeConfig()
useHead({ title: () => `${config.public.appName} - ${t('organization.choose')}` })

const columns = computed<TableColumn[]>(() => [
    { key: 'name', label: t('organization.name') },
    { key: 'description', label: t('common.description') },
    { key: 'actions', label: t('common.actions'), class: 'w-32 text-center' },
])

const toast = useToast()
const { $csrfFetch } = useNuxtApp()
const { organization: current } = useOrganization()

const { data, status, refresh } = await useFetch('/api/organizations')

type Organization = NonNullable<typeof data.value>['owned'][number]

const tables = computed(() => [
    { title: t('organization.owned'), owned: true, rows: data.value?.owned ?? [], emptyText: t('organization.ownedEmpty') },
    { title: t('organization.joined'), owned: false, rows: data.value?.joined ?? [], emptyText: t('organization.joinedEmpty') },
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
        toast.success(t('organization.deleted'))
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
        <AppPageTitle :text="$t('organization.choose')" />
        <AppBreadcrumb :items="[{ label: $t('organization.title') }, { label: $t('organization.choose') }]" />

        <AppCard v-for="(table, index) in tables" :key="String(table.owned)" :title="table.title" class="mb-6">
            <template v-if="index === 0" #action>
                <NuxtLink to="/organizations/create" class="btn btn-sm bg-primary text-white">
                    <i class="iconify lucide--plus size-4"></i>
                    {{ $t('organization.create') }}
                </NuxtLink>
            </template>

            <AppTable :columns="columns" :rows="table.rows" :searchable="false" :loading="status === 'pending' && !data" :empty-text="table.emptyText">
                <template #cell-name="{ row }">{{ row.name || '-' }}</template>
                <template #cell-description="{ row }">{{ row.description || '-' }}</template>
                <template #cell-actions="{ row }">
                    <div class="flex items-center justify-center gap-1">
                        <AppActionButton icon="iconify lucide--log-in" :label="$t('common.open')" @click="navigateTo(`/app/${row.id}/dashboard`)" />
                        <template v-if="table.owned">
                            <AppActionButton icon="iconify lucide--pencil" :label="$t('common.edit')" @click="navigateTo(`/organizations/${row.id}/edit`)" />
                            <AppActionButton icon="iconify lucide--trash-2" :label="$t('common.delete')" variant="danger" :disabled="fetching" @click="openDelete(row)" />
                        </template>
                    </div>
                </template>
            </AppTable>
        </AppCard>

        <AppModal v-model="deleteOpen" :title="$t('organization.delete')" size="sm" :persistent="removing">
            <i18n-t keypath="organization.deleteConfirm" tag="p" scope="global" class="text-default-700">
                <template #name><span class="font-semibold">{{ deleting?.name }}</span></template>
            </i18n-t>

            <template #footer>
                <AppButton soft variant="secondary" :disabled="removing" @click="deleteOpen = false">{{ $t('common.cancel') }}</AppButton>
                <AppButton variant="danger" :disabled="removing" @click="remove">{{ removing ? $t('common.deleting') : $t('common.delete') }}</AppButton>
            </template>
        </AppModal>
    </div>
</template>
