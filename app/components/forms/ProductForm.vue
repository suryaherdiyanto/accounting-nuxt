<script setup lang="ts">
import { IMAGE_ACCEPT, type UploadedFile } from '#shared/upload'
import type { ProductType } from '#shared/types/product'
import { isPhysicalProduct, productTypes } from '#shared/types/product'

export type ProductFormData = {
    name: string
    sku: string
    product_type: ProductType | ''
    cost_price: number | null
    selling_price: number | null
    include_tax: boolean
    description: string
    // The uploaded image
    file: Pick<UploadedFile, 'id' | 'filename'> | null
}

defineProps<{
    id: string
    // field name -> message, as returned by the API
    errors?: Record<string, string>
}>()

const emit = defineEmits<{
    submit: []
}>()

const model = defineModel<ProductFormData>({ required: true })
// Whether the image is still being uploaded, saving now would leave it out
const uploading = defineModel<boolean>('uploading', { default: false })

const { t } = useI18n()
const typeOptions = computed(() => productTypes.map(value => ({ label: t(`product.types.${value}`), value })))

/* Image */
// Picked in this form. `model.file` follows once it is uploaded, so a failed or cancelled upload keeps the current image
const files = ref<File[]>([])
const uploadedFile = shallowRef<File>()

function onUploaded(file: File, { id, filename }: UploadedFile) {
    uploadedFile.value = file
    model.value.file = { id, filename }
}

watch([files, uploadedFile], ([current], [previous]) => {
    uploading.value = current.some(file => file !== uploadedFile.value)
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

        <AppTextInput v-if="isPhysicalProduct(model.product_type)" v-model="model.sku" :label="$t('product.sku')" :placeholder="$t('product.skuPlaceholder')" maxlength="100" :error-message="errors?.sku" />
        <AppSelect v-model="model.product_type" :label="$t('product.type')" :placeholder="$t('product.typePlaceholder')" :options="typeOptions" is-required :error-message="errors?.product_type" />
        <AppMoneyInput v-if="isPhysicalProduct(model.product_type)" v-model="model.cost_price" :label="$t('product.costPrice')" :placeholder="$t('product.pricePlaceholder')" is-required :error-message="errors?.cost_price">
            <template #prefix>Rp</template>
        </AppMoneyInput>
        <AppMoneyInput v-model="model.selling_price" :label="$t('product.sellingPrice')" :placeholder="$t('product.pricePlaceholder')" is-required :error-message="errors?.selling_price">
            <template #prefix>Rp</template>
        </AppMoneyInput>
        <AppCheckbox v-model="model.include_tax" :label="$t('product.includeTax')" :error-message="errors?.include_tax" />
        <AppTextarea v-model="model.description" :label="$t('common.description')" :placeholder="$t('product.descriptionPlaceholder')" :error-message="errors?.description" />

        <AppFileUpload v-model="files" :label="$t('product.image')" :accept="IMAGE_ACCEPT" auto-upload :error-message="errors?.file_id" @uploaded="onUploaded" />
        <p v-if="uploading" class="mb-3 text-sm text-default-500">{{ $t('product.imageUploading') }}</p>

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
