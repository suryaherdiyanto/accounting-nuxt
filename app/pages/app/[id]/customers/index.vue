<script setup lang="ts">
const { t } = useI18n()
const getErrorMessage = useErrorMessage()
const config = useRuntimeConfig()
useHead({ title: () => `${config.public.appName} - ${t('customer.title')}` })

const toast = useToast()
const { $csrfFetch } = useNuxtApp()
const { organization, appPath } = useOrganization()
// Fixed for as long as the page is open, switching organization opens a new page
const endpoint = `/api/organizations/${organization.value!.id}/customers` as const
const listPath = appPath('/customers')

const columns = computed<TableColumn[]>(() => [
    { key: 'name', label: t('customer.name') },
    { key: 'phone', label: t('customer.phone') },
    { key: 'email', label: t('customer.email') },
    { key: 'actions', label: t('common.actions'), class: 'w-32 text-center' },
])

/* List, the state lives in the URL query */
const { listQuery, setSearch } = useListQuery()

const { data, status, refresh } = await useFetch(endpoint, {
    query: computed(() => ({
        page: listQuery.page,
        per_page: listQuery.perPage,
        search: listQuery.search,
    })),
})

type Customer = NonNullable<typeof data.value>['items'][number]

/* Actions */
const fetching = ref(false)

// The list may be stale, get the current record before acting on it
async function fetchCustomer(row: Customer): Promise<Customer | null> {
    fetching.value = true

    try {
        return await $fetch<Customer>(`${endpoint}/${row.id}`)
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
const viewing = ref<Customer | null>(null)
const viewOpen = computed({
    get: () => viewing.value !== null,
    set: (value) => { if (!value) viewing.value = null },
})

async function openView(row: Customer) {
    viewing.value = await fetchCustomer(row)
}

/* Edit */
async function openEdit(row: Customer) {
    const customer = await fetchCustomer(row)
    if (customer) await navigateTo(`${listPath}/${customer.id}/edit`)
}

/* Delete */
const deleting = ref<Customer | null>(null)
const deleteOpen = computed({
    get: () => deleting.value !== null,
    set: (value) => { if (!value) deleting.value = null },
})
const removing = ref(false)

async function openDelete(row: Customer) {
    deleting.value = await fetchCustomer(row)
}

async function remove() {
    if (!deleting.value) return
    removing.value = true

    try {
        await $csrfFetch(`${endpoint}/${deleting.value.id}`, { method: 'DELETE' })
        toast.success(t('customer.deleted'))
        deleting.value = null
        await refresh()

        // That was the last row of the last page, step back
        const lastPage = Math.max(data.value?.totalPages ?? 1, 1)
        if (listQuery.page > lastPage) listQuery.page = lastPage
    } catch (error: any) {
        toast.error(getErrorMessage(error))
    } finally {
        removing.value = false
    }
}
</script>

<template>
    <AppPageTitle :text="$t('customer.title')" />
    <AppBreadcrumb :items="[{ label: $t('nav.management') }, { label: $t('customer.title') }]" />

    <AppCard :title="$t('customer.title')">
        <template #action>
            <NuxtLink :to="`${listPath}/create`" class="btn btn-sm bg-primary text-white">
                <i class="iconify lucide--plus size-4"></i>
                {{ $t('customer.create') }}
            </NuxtLink>
        </template>

        <div class="text-default-700">
            <AppTable
                :columns="columns"
                :rows="data?.items ?? []"
                :search="listQuery?.search || undefined"
                :loading="status === 'pending' && !data"
                :search-placeholder="$t('customer.searchPlaceholder')"
                @search="setSearch"
            >
                <template #cell-email="{ row }">{{ row.email || '-' }}</template>

                <template #cell-actions="{ row }">
                    <div class="flex items-center justify-center gap-1">
                        <AppActionButton icon="iconify lucide--eye" :label="$t('common.view')" :disabled="fetching" @click="openView(row)" />
                        <AppActionButton icon="iconify lucide--pencil" :label="$t('common.edit')" :disabled="fetching" @click="openEdit(row)" />
                        <AppActionButton icon="iconify lucide--trash-2" :label="$t('common.delete')" variant="danger" :disabled="fetching" @click="openDelete(row)" />
                    </div>
                </template>
            </AppTable>

            <AppPagination v-model:page="listQuery.page" :total="data?.total ?? 0" :total-pages="data?.totalPages ?? 0" :per-page="listQuery.perPage" />
        </div>
    </AppCard>

    <!-- View -->
    <AppModal v-model="viewOpen" :title="$t('customer.detail')">
        <dl v-if="viewing" class="grid grid-cols-3 gap-x-4 gap-y-3 text-sm">
            <dt class="text-default-500">{{ $t('customer.name') }}</dt>
            <dd class="col-span-2 break-words font-medium text-default-800">{{ viewing.name }}</dd>

            <dt class="text-default-500">{{ $t('customer.phone') }}</dt>
            <dd class="col-span-2 text-default-800">{{ viewing.phone }}</dd>

            <dt class="text-default-500">{{ $t('customer.email') }}</dt>
            <dd class="col-span-2 break-words text-default-800">{{ viewing.email || '-' }}</dd>

            <dt class="text-default-500">{{ $t('customer.address') }}</dt>
            <dd class="col-span-2 whitespace-pre-line break-words text-default-800">{{ viewing.address || '-' }}</dd>
        </dl>

        <template #footer>
            <AppButton soft variant="secondary" @click="viewOpen = false">{{ $t('common.close') }}</AppButton>
        </template>
    </AppModal>

    <!-- Delete -->
    <AppModal v-model="deleteOpen" :title="$t('customer.delete')" size="sm" :persistent="removing">
        <i18n-t keypath="customer.deleteConfirm" tag="p" scope="global" class="text-default-700">
            <template #name><span class="font-semibold">{{ deleting?.name }}</span></template>
        </i18n-t>

        <template #footer>
            <AppButton soft variant="secondary" :disabled="removing" @click="deleteOpen = false">{{ $t('common.cancel') }}</AppButton>
            <AppButton variant="danger" :disabled="removing" @click="remove">{{ removing ? $t('common.deleting') : $t('common.delete') }}</AppButton>
        </template>
    </AppModal>
</template>
