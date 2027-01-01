<script setup lang="ts">
const { t } = useI18n()
const getErrorMessage = useErrorMessage()
const config = useRuntimeConfig()
useHead({ title: () => `${config.public.appName} - ${t('product.title')}` })

const toast = useToast()
const { $csrfFetch } = useNuxtApp()
const { organization, appPath } = useOrganization()
// Fixed for as long as the page is open, switching organization opens a new page
const endpoint = `/api/organizations/${organization.value!.id}/products` as const
const listPath = appPath('/products')

const columns = computed<TableColumn[]>(() => [
    { key: 'name', label: t('product.name') },
    { key: 'sku', label: t('product.sku') },
    { key: 'product_type', label: t('product.type') },
    { key: 'cost_price', label: t('product.costPrice'), class: 'text-end' },
    { key: 'selling_price', label: t('product.sellingPrice'), class: 'text-end' },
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

type Product = NonNullable<typeof data.value>['items'][number]

/* Actions */
const fetching = ref(false)

// The list may be stale, get the current record before acting on it
async function fetchProduct(row: Product): Promise<Product | null> {
    fetching.value = true

    try {
        return await $fetch<Product>(`${endpoint}/${row.id}`)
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
const viewing = ref<Product | null>(null)
const viewOpen = computed({
    get: () => viewing.value !== null,
    set: (value) => { if (!value) viewing.value = null },
})

async function openView(row: Product) {
    viewing.value = await fetchProduct(row)
}

/* Edit */
async function openEdit(row: Product) {
    const product = await fetchProduct(row)
    if (product) await navigateTo(`${listPath}/${product.id}/edit`)
}

/* Delete */
const deleting = ref<Product | null>(null)
const deleteOpen = computed({
    get: () => deleting.value !== null,
    set: (value) => { if (!value) deleting.value = null },
})
const removing = ref(false)

async function openDelete(row: Product) {
    deleting.value = await fetchProduct(row)
}

async function remove() {
    if (!deleting.value) return
    removing.value = true

    try {
        await $csrfFetch(`${endpoint}/${deleting.value.id}`, { method: 'DELETE' })
        toast.success(t('product.deleted'))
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
    <AppPageTitle :text="$t('product.title')" />
    <AppBreadcrumb :items="[{ label: $t('nav.management') }, { label: $t('product.title') }]" />

    <AppCard :title="$t('product.title')">
        <template #action>
            <NuxtLink :to="`${listPath}/create`" class="btn btn-sm bg-primary text-white">
                <i class="iconify lucide--plus size-4"></i>
                {{ $t('product.create') }}
            </NuxtLink>
        </template>

        <div class="text-default-700">
            <AppTable
                :columns="columns"
                :rows="data?.items ?? []"
                :search="listQuery?.search || undefined"
                :loading="status === 'pending' && !data"
                :search-placeholder="$t('product.searchPlaceholder')"
                @search="setSearch"
            >
                <template #cell-sku="{ row }">{{ row.sku || '-' }}</template>
                <template #cell-product_type="{ row }">{{ $t(`product.types.${row.productType}`) }}</template>
                <template #cell-cost_price="{ row }">{{ row.costPrice === null ? '-' : formatMoney(row.costPrice, organization?.currency?.code, 2) }}</template>
                <template #cell-selling_price="{ row }">{{ formatMoney(row.sellingPrice, organization?.currency?.code, 2) }}</template>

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
    <AppModal v-model="viewOpen" :title="$t('product.detail')">
        <dl v-if="viewing" class="grid grid-cols-3 gap-x-4 gap-y-3 text-sm">
            <dt class="text-default-500">{{ $t('product.name') }}</dt>
            <dd class="col-span-2 font-medium text-default-800">{{ viewing.name }}</dd>

            <dt class="text-default-500">{{ $t('product.sku') }}</dt>
            <dd class="col-span-2 text-default-800">{{ viewing.sku || '-' }}</dd>

            <dt class="text-default-500">{{ $t('product.type') }}</dt>
            <dd class="col-span-2 text-default-800">{{ $t(`product.types.${viewing.productType}`) }}</dd>

            <dt class="text-default-500">{{ $t('product.costPrice') }}</dt>
            <dd class="col-span-2 text-default-800">{{ viewing.costPrice === null ? '-' : formatMoney(viewing.costPrice, organization?.currency?.code, 2) }}</dd>

            <dt class="text-default-500">{{ $t('product.sellingPrice') }}</dt>
            <dd class="col-span-2 text-default-800">{{ formatMoney(viewing.sellingPrice, organization?.currency?.code, 2) }}</dd>

            <dt class="text-default-500">{{ $t('product.tax') }}</dt>
            <dd class="col-span-2 text-default-800">{{ viewing.includeTax ? $t('product.taxIncluded') : $t('product.taxExcluded') }}</dd>

            <dt class="text-default-500">{{ $t('common.description') }}</dt>
            <dd class="col-span-2 whitespace-pre-line break-words text-default-800">{{ viewing.description || '-' }}</dd>

            <dt class="text-default-500">{{ $t('product.image') }}</dt>
            <dd class="col-span-2 break-words text-default-800">{{ viewing.file?.filename ?? '-' }}</dd>

            <dt class="text-default-500">{{ $t('product.createdAt') }}</dt>
            <dd class="col-span-2 text-default-800">{{ formatDateTime(viewing.createdAt!, $i18n.locale) }}</dd>

            <dt class="text-default-500">{{ $t('product.updatedAt') }}</dt>
            <dd class="col-span-2 text-default-800">{{ formatDateTime(viewing.updatedAt!, $i18n.locale) }}</dd>
        </dl>

        <template #footer>
            <AppButton soft variant="secondary" @click="viewOpen = false">{{ $t('common.close') }}</AppButton>
        </template>
    </AppModal>

    <!-- Delete -->
    <AppModal v-model="deleteOpen" :title="$t('product.delete')" size="sm" :persistent="removing">
        <i18n-t keypath="product.deleteConfirm" tag="p" scope="global" class="text-default-700">
            <template #name><span class="font-semibold">{{ deleting?.name }}</span></template>
        </i18n-t>

        <template #footer>
            <AppButton soft variant="secondary" :disabled="removing" @click="deleteOpen = false">{{ $t('common.cancel') }}</AppButton>
            <AppButton variant="danger" :disabled="removing" @click="remove">{{ removing ? $t('common.deleting') : $t('common.delete') }}</AppButton>
        </template>
    </AppModal>
</template>
