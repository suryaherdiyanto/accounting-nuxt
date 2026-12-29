<script setup lang="ts">
import type { ProductFormData } from '~/components/forms/ProductForm.vue'

const { t } = useI18n()
const getErrorMessage = useErrorMessage()
const config = useRuntimeConfig()
useHead({ title: () => `${config.public.appName} - ${t('product.edit')}` })

const toast = useToast()
const { $csrfFetch } = useNuxtApp()
const { organization, appPath } = useOrganization()
const recordId = String((useRoute().params as { recordId: string }).recordId)
// Fixed for as long as the page is open, switching organization opens a new page
const endpoint = `/api/organizations/${organization.value!.id}/products/${encodeURIComponent(recordId)}`
const listPath = appPath('/products')

type ProductDetail = Omit<ProductFormData, 'sku' | 'description' | 'include_tax'> & {
    sku: string | null
    description: string | null
    include_tax: boolean | null
}

const { data: product, error } = await useFetch<ProductDetail>(endpoint)

if (!product.value) {
    const statusCode = error.value?.statusCode ?? 404
    throw createError({ statusCode, message: statusCode === 404 ? t('errors.product.notFound') : getErrorMessage(error.value), fatal: true })
}

const { name, sku, product_type, cost_price, selling_price, include_tax, description, file } = product.value
const form = ref<ProductFormData>({
    name,
    sku: sku ?? '',
    product_type,
    cost_price,
    selling_price,
    include_tax: include_tax ?? false,
    description: description ?? '',
    file,
})
const formErrors = ref<Record<string, string>>({})
const saving = ref(false)
const uploading = ref(false)

async function save(createNew = false) {
    saving.value = true
    formErrors.value = {}

    try {
        await $csrfFetch(endpoint, { method: 'PUT', body: toProductBody(form.value) })
        toast.success(t('product.updated'))
        await navigateTo(createNew ? `${listPath}/create` : listPath)
    } catch (error: any) {
        const errors = error?.data?.data?.errors
        if (errors) formErrors.value = errors
        else toast.error(getErrorMessage(error))
    } finally {
        saving.value = false
    }
}
</script>

<template>
    <div>
        <AppPageTitle :text="$t('product.edit')" />
        <AppBreadcrumb :items="[{ label: $t('nav.management') }, { label: $t('product.title'), to: listPath }, { label: $t('product.edit') }]" />

        <AppCard :title="$t('product.data')">
            <ProductForm id="product-form" v-model="form" v-model:uploading="uploading" :errors="formErrors" @submit="save()" />

            <div class="mt-3 flex flex-wrap justify-end gap-2">
                <AppButton soft variant="secondary" :disabled="saving" @click="navigateTo(listPath)">{{ $t('common.back') }}</AppButton>
                <AppButton soft :disabled="saving || uploading" @click="save(true)">{{ $t('common.saveAndNew') }}</AppButton>
                <AppButton type="submit" form="product-form" :disabled="saving || uploading">{{ saving ? $t('common.saving') : $t('common.save') }}</AppButton>
            </div>
        </AppCard>
    </div>
</template>
