<script setup lang="ts">
import type { CategoryFormData } from '~/components/forms/CategoryForm.vue'

const { t } = useI18n()
const getErrorMessage = useErrorMessage()
const config = useRuntimeConfig()
useHead({ title: () => `${config.public.appName} - ${t('category.title')}` })

const toast = useToast()
const { $csrfFetch } = useNuxtApp()
const { organization } = useOrganization()
// Fixed for as long as the page is open, switching organization opens a new page
const endpoint = `/api/organizations/${organization.value!.id}/categories` as const

const columns = computed<TableColumn[]>(() => [
    { key: 'name', label: t('category.name') },
    { key: 'slug', label: t('category.slug') },
    { key: 'description', label: t('common.description') },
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

type Category = NonNullable<typeof data.value>['items'][number]

/* Actions */
const fetching = ref(false)

// The list may be stale, get the current record before acting on it
async function fetchCategory(row: Category): Promise<Category | null> {
    fetching.value = true

    try {
        return await $fetch<Category>(`${endpoint}/${row.id}`)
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
            await $csrfFetch(endpoint, { method: 'POST', body: form.value })
        } else {
            await $csrfFetch(`${endpoint}/${editingId.value}`, { method: 'PUT', body: form.value })
        }

        toast.success(editingId.value === null ? t('category.created') : t('category.updated'))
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
        await $csrfFetch(`${endpoint}/${deleting.value.id}`, { method: 'DELETE' })
        toast.success(t('category.deleted'))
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
    <AppPageTitle :text="$t('category.title')" />
    <AppBreadcrumb :items="[{ label: $t('nav.management') }, { label: $t('category.title') }]" />

    <AppCard :title="$t('category.title')">
        <template #action>
            <AppButton size="sm" @click="openCreate">
                <i class="iconify lucide--plus size-4"></i>
                {{ $t('category.create') }}
            </AppButton>
        </template>

        <div class="text-default-700">
            <AppTable
                :columns="columns"
                :rows="data?.items ?? []"
                :search="listQuery?.search || undefined"
                :loading="status === 'pending' && !data"
                :search-placeholder="$t('category.searchPlaceholder')"
                @search="setSearch"
            >
                <template #cell-description="{ row }">{{ row.description || '-' }}</template>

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
    <AppModal v-model="viewOpen" :title="$t('category.detail')">
        <dl v-if="viewing" class="grid grid-cols-3 gap-x-4 gap-y-3 text-sm">
            <dt class="text-default-500">{{ $t('category.name') }}</dt>
            <dd class="col-span-2 font-medium text-default-800">{{ viewing.name }}</dd>

            <dt class="text-default-500">{{ $t('category.slug') }}</dt>
            <dd class="col-span-2 text-default-800">{{ viewing.slug }}</dd>

            <dt class="text-default-500">{{ $t('common.description') }}</dt>
            <dd class="col-span-2 whitespace-pre-line break-words text-default-800">{{ viewing.description || '-' }}</dd>
        </dl>

        <template #footer>
            <AppButton soft variant="secondary" @click="viewOpen = false">{{ $t('common.close') }}</AppButton>
        </template>
    </AppModal>

    <!-- Create / edit -->
    <AppModal v-model="formOpen" :title="editingId === null ? $t('category.create') : $t('category.edit')" :persistent="saving">
        <CategoryForm id="category-form" v-model="form" :errors="formErrors" @submit="save" />

        <template #footer>
            <AppButton soft variant="secondary" :disabled="saving" @click="formOpen = false">{{ $t('common.cancel') }}</AppButton>
            <AppButton type="submit" form="category-form" :disabled="saving">{{ saving ? $t('common.saving') : $t('common.save') }}</AppButton>
        </template>
    </AppModal>

    <!-- Delete -->
    <AppModal v-model="deleteOpen" :title="$t('category.delete')" size="sm" :persistent="removing">
        <i18n-t keypath="category.deleteConfirm" tag="p" scope="global" class="text-default-700">
            <template #name><span class="font-semibold">{{ deleting?.name }}</span></template>
        </i18n-t>

        <template #footer>
            <AppButton soft variant="secondary" :disabled="removing" @click="deleteOpen = false">{{ $t('common.cancel') }}</AppButton>
            <AppButton variant="danger" :disabled="removing" @click="remove">{{ removing ? $t('common.deleting') : $t('common.delete') }}</AppButton>
        </template>
    </AppModal>
</template>
