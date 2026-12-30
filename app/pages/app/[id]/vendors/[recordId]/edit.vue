<script setup lang="ts">
import type { VendorFormData } from '~/components/forms/VendorForm.vue'

const { t } = useI18n()
const getErrorMessage = useErrorMessage()
const config = useRuntimeConfig()
useHead({ title: () => `${config.public.appName} - ${t('vendor.edit')}` })

const toast = useToast()
const { $csrfFetch } = useNuxtApp()
const { organization, appPath } = useOrganization()
const recordId = String((useRoute().params as { recordId: string }).recordId)
// Fixed for as long as the page is open, switching organization opens a new page
const endpoint = `/api/organizations/${organization.value!.id}/vendors/${encodeURIComponent(recordId)}`
const listPath = appPath('/vendors')

type VendorDetail = { id: string, name: string, phone: string, email: string | null, address: string | null }

const { data: vendor, error } = await useFetch<VendorDetail>(endpoint)

if (!vendor.value) {
    const statusCode = error.value?.statusCode ?? 404
    throw createError({ statusCode, message: statusCode === 404 ? t('errors.vendor.notFound') : getErrorMessage(error.value), fatal: true })
}

const form = ref<VendorFormData>({
    name: vendor.value.name,
    phone: vendor.value.phone,
    email: vendor.value.email ?? '',
    address: vendor.value.address ?? '',
})
const formErrors = ref<Record<string, string>>({})
const saving = ref(false)

async function save(createNew = false) {
    if (saving.value) return
    saving.value = true
    formErrors.value = {}

    try {
        await $csrfFetch(endpoint, { method: 'PUT', body: form.value })
        toast.success(t('vendor.updated'))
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
        <AppPageTitle :text="$t('vendor.edit')" />
        <AppBreadcrumb :items="[{ label: $t('nav.management') }, { label: $t('vendor.title'), to: listPath }, { label: $t('vendor.edit') }]" />

        <AppCard :title="$t('vendor.edit')">
            <VendorForm id="vendor-form" v-model="form" :errors="formErrors" @submit="save()" />

            <div class="mt-3 flex flex-wrap justify-end gap-2">
                <AppButton type="submit" form="vendor-form" :disabled="saving">{{ saving ? $t('common.saving') : $t('common.save') }}</AppButton>
                <AppButton soft :disabled="saving" @click="save(true)">{{ $t('common.saveAndNew') }}</AppButton>
                <AppButton soft variant="secondary" :disabled="saving" @click="navigateTo(listPath)">{{ $t('common.back') }}</AppButton>
            </div>
        </AppCard>
    </div>
</template>
