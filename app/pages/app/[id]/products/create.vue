<script setup lang="ts">
import type { ProductFormData } from '~/components/forms/ProductForm.vue'

const { t } = useI18n()
const getErrorMessage = useErrorMessage()
const config = useRuntimeConfig()
useHead({ title: () => `${config.public.appName} - ${t('product.create')}` })

const toast = useToast()
const { $csrfFetch } = useNuxtApp()
const { organization, appPath } = useOrganization()
// Fixed for as long as the page is open, switching organization opens a new page
const endpoint = `/api/organizations/${organization.value!.id}/products` as const
const listPath = appPath('/products')

const emptyForm = (): ProductFormData => ({
    name: '',
    sku: '',
    product_type: '',
    cost_price: null,
    selling_price: null,
    include_tax: false,
    description: '',
    file: null,
})

const form = ref<ProductFormData>(emptyForm())
// Changed to start over with a new form, the picked image is not part of the data
const formKey = ref(0)
const formErrors = ref<Record<string, string>>({})
const saving = ref(false)
const uploading = ref(false)

async function save(createNew = false) {
    saving.value = true
    formErrors.value = {}

    try {
        await $csrfFetch(endpoint, { method: 'POST', body: toProductBody(form.value) })
        toast.success(t('product.created'))

        if (createNew) {
            form.value = emptyForm()
            formKey.value++
        } else {
            await navigateTo(listPath)
        }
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
        <AppPageTitle :text="$t('product.create')" />
        <AppBreadcrumb :items="[{ label: $t('nav.management') }, { label: $t('product.title'), to: listPath }, { label: $t('product.create') }]" />

        <AppCard :title="$t('product.data')">
            <ProductForm id="product-form" :key="formKey" v-model="form" v-model:uploading="uploading" :errors="formErrors" @submit="save()" />

            <div class="mt-3 flex flex-wrap justify-end gap-2">
                <AppButton soft variant="secondary" :disabled="saving" @click="navigateTo(listPath)">{{ $t('common.back') }}</AppButton>
                <AppButton soft :disabled="saving || uploading" @click="save(true)">{{ $t('common.saveAndNew') }}</AppButton>
                <AppButton type="submit" form="product-form" :disabled="saving || uploading">{{ saving ? $t('common.saving') : $t('common.save') }}</AppButton>
            </div>
        </AppCard>
    </div>
</template>
