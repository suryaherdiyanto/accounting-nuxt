<script setup lang="ts">
import { IMAGE_ACCEPT, type UploadedFile } from '#shared/upload'
import { isPhysicalProduct, productTypes } from '#shared/types/product'
import type { ProductFormData } from '~/types/product'

defineProps<{
    id: string
    // field name -> message, as returned by the API
    errors?: Record<string, string>
}>()

const emit = defineEmits<{
    submit: []
}>()

const model = defineModel<ProductFormData>({ required: true })
// Whether the image is still being uploaded or a category created, saving now would leave it out
const uploading = defineModel<boolean>('uploading', { default: false })

const { t } = useI18n()
const typeOptions = computed(() => productTypes.map(value => ({ label: t(`product.types.${value}`), value })))

/* Categories */
type Category = ProductFormData['categories'][number]

const getErrorMessage = useErrorMessage()
const { $csrfFetch } = useNuxtApp()
const { organization } = useOrganization()
const categoriesEndpoint = `/api/organizations/${organization.value!.id}/categories` as const

const toOption = ({ id, name }: Category) => ({ value: id, label: name })
const selectedCategories = computed({
    get: () => model.value.categories.map(toOption),
    set: (options) => { model.value.categories = options.map(({ value, label }) => ({ id: String(value), name: label })) },
})

const categoryOptions = ref<ReturnType<typeof toOption>[]>([])
const searching = ref(false)
const creating = ref(false)
const categoryError = ref('')
// Only the answer of the last search counts, an earlier one may arrive after it
let searchId = 0

async function searchCategories(search: string) {
    const current = ++searchId
    searching.value = true
    categoryError.value = ''

    try {
        const { items } = await $fetch<{ items: Category[] }>(categoriesEndpoint, { query: { search: search || undefined, per_page: 100 } })
        if (current === searchId) categoryOptions.value = items.map(toOption)
    } catch (error: any) {
        if (current === searchId) categoryError.value = getErrorMessage(error)
    } finally {
        if (current === searchId) searching.value = false
    }
}

async function createCategory(name: string) {
    if (creating.value) return
    creating.value = true
    categoryError.value = ''

    try {
        const category = await $csrfFetch<Category>(categoriesEndpoint, { method: 'POST', body: { name } })
        model.value.categories = [...model.value.categories, { id: category.id, name: category.name }]
        categoryOptions.value = [...categoryOptions.value, toOption(category)]
    } catch (error: any) {
        // e.g. another name with the same slug
        const errors = error?.data?.data?.errors
        categoryError.value = errors?.name ?? errors?.slug ?? getErrorMessage(error)
    } finally {
        creating.value = false
    }
}

/* Image */
// Picked in this form. `model.file` follows once it is uploaded, so a failed or cancelled upload keeps the current image
const files = ref<File[]>([])
const uploadedFile = shallowRef<File>()

function onUploaded(file: File, { id, filename }: UploadedFile) {
    uploadedFile.value = file
    model.value.file = { id, filename }
}

const imageUploading = computed(() => files.value.some(file => file !== uploadedFile.value))
watch([imageUploading, creating], () => { uploading.value = imageUploading.value || creating.value })

watch([files, uploadedFile], ([current], [previous]) => {
    // Removed after it was uploaded
    if (!current.length && previous[0] && previous[0] === uploadedFile.value) model.value.file = null
})

// Enter submits the form too
function submit() {
    if (!uploading.value) emit('submit')
}
</script>

<template>
    <form :id="id" novalidate @submit.prevent="submit">
        <AppTextInput v-model="model.name" :label="$t('product.name')" :placeholder="$t('product.namePlaceholder')" maxlength="255" is-required :error-message="errors?.name" />

        <AppSelect v-model="model.productType" :label="$t('product.type')" :placeholder="$t('product.typePlaceholder')" :options="typeOptions" is-required :error-message="errors?.productType" />
        <AppMultiSelect
            v-model="selectedCategories"
            :label="$t('product.categories')"
            :placeholder="$t('product.categoriesPlaceholder')"
            :options="categoryOptions"
            :loading="searching || creating"
            :error-message="categoryError || errors?.category_ids"
            maxlength="50"
            creatable
            @search="searchCategories"
            @create="createCategory"
        />
        <AppMoneyInput v-if="isPhysicalProduct(model.productType)" v-model="model.costPrice" :label="$t('product.costPrice')" :placeholder="$t('product.pricePlaceholder')" is-required :error-message="errors?.costPrice">
            <template #prefix>Rp</template>
        </AppMoneyInput>
        <AppMoneyInput v-model="model.sellingPrice" :label="$t('product.sellingPrice')" :placeholder="$t('product.pricePlaceholder')" is-required :error-message="errors?.sellingPrice">
            <template #prefix>Rp</template>
        </AppMoneyInput>
        <AppCheckbox v-model="model.includeTax" :label="$t('product.includeTax')" :error-message="errors?.includeTax" />
        <AppTextarea v-model="model.description" :label="$t('common.description')" :placeholder="$t('product.descriptionPlaceholder')" :error-message="errors?.description" />

        <AppFileUpload v-model="files" :label="$t('product.image')" :accept="IMAGE_ACCEPT" auto-upload :error-message="errors?.file_id" @uploaded="onUploaded" />
        <p v-if="imageUploading" class="mb-3 text-sm text-default-500">{{ $t('product.imageUploading') }}</p>

        <!-- The saved image, only its name because files can't be downloaded yet -->
        <div v-if="model.file && !files.length" class="mb-3 flex items-center gap-3 rounded border border-dashed border-default-200 p-2.5 dark:border-white/14">
            <i class="iconify lucide--image size-6 shrink-0 text-default-500"></i>
            <span class="min-w-0 flex-1 truncate text-sm font-semibold text-default-800">{{ model.file.filename }}</span>
            <button type="button" class="shrink-0 text-danger" :aria-label="$t('upload.remove', { name: model.file.filename })" @click="model.file = null">
                <i class="iconify lucide--x size-4"></i>
            </button>
        </div>
    </form>
</template>
