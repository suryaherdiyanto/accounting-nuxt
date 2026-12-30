<script setup lang="ts">
import type { CustomerFormData } from '~/components/forms/CustomerForm.vue'

const { t } = useI18n()
const getErrorMessage = useErrorMessage()
const config = useRuntimeConfig()
useHead({ title: () => `${config.public.appName} - ${t('customer.edit')}` })

const toast = useToast()
const { $csrfFetch } = useNuxtApp()
const { organization, appPath } = useOrganization()
const { recordId } = useRoute().params as { recordId: string }
// Fixed for as long as the page is open, switching organization opens a new page
const endpoint = `/api/organizations/${organization.value!.id}/customers/${encodeURIComponent(recordId)}`
const listPath = appPath('/customers')

type CustomerDetail = Pick<CustomerFormData, 'name' | 'phone'> & Record<'email' | 'address', string | null>

const { data: customer, error } = await useFetch<CustomerDetail>(endpoint)

if (!customer.value) {
    const statusCode = error.value?.statusCode ?? 404
    throw createError({ statusCode, message: statusCode === 404 ? t('errors.customer.notFound') : getErrorMessage(error.value), fatal: true })
}

const form = ref<CustomerFormData>({
    name: customer.value.name,
    phone: customer.value.phone,
    email: customer.value.email ?? '',
    address: customer.value.address ?? '',
})
const formErrors = ref<Record<string, string>>({})
const saving = ref(false)

async function save(createAnother = false) {
    saving.value = true
    formErrors.value = {}

    try {
        await $csrfFetch(endpoint, { method: 'PUT', body: form.value })
        toast.success(t('customer.updated'))
        await navigateTo(createAnother ? `${listPath}/create` : listPath)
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
        <AppPageTitle :text="$t('customer.edit')" />
        <AppBreadcrumb :items="[{ label: $t('nav.management') }, { label: $t('customer.title'), to: listPath }, { label: $t('customer.edit') }]" />

        <AppCard :title="$t('customer.data')">
            <CustomerForm id="customer-form" v-model="form" :errors="formErrors" @submit="save()" />

            <div class="mt-3 flex flex-wrap justify-end gap-2">
                <AppButton soft variant="secondary" :disabled="saving" @click="navigateTo(listPath)">{{ $t('common.back') }}</AppButton>
                <AppButton soft :disabled="saving" @click="save(true)">{{ $t('common.saveAndNew') }}</AppButton>
                <AppButton type="submit" form="customer-form" :disabled="saving">{{ saving ? $t('common.saving') : $t('common.save') }}</AppButton>
            </div>
        </AppCard>
    </div>
</template>
