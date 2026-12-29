<script setup lang="ts">
import type { CustomerFormData } from '~/components/forms/CustomerForm.vue'

const { t } = useI18n()
const getErrorMessage = useErrorMessage()
const config = useRuntimeConfig()
useHead({ title: () => `${config.public.appName} - ${t('customer.create')}` })

const toast = useToast()
const { $csrfFetch } = useNuxtApp()
const { organization, appPath } = useOrganization()
// Fixed for as long as the page is open, switching organization opens a new page
const endpoint = `/api/organizations/${organization.value!.id}/customers`
const listPath = appPath('/customers')

const emptyForm = (): CustomerFormData => ({ name: '', phone: '', email: '', address: '' })

const form = ref<CustomerFormData>(emptyForm())
const formErrors = ref<Record<string, string>>({})
const saving = ref(false)

async function save(createAnother = false) {
    saving.value = true
    formErrors.value = {}

    try {
        await $csrfFetch(endpoint, { method: 'POST', body: form.value })
        toast.success(t('customer.created'))

        if (createAnother) form.value = emptyForm()
        else await navigateTo(listPath)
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
        <AppPageTitle :text="$t('customer.create')" />
        <AppBreadcrumb :items="[{ label: $t('nav.management') }, { label: $t('customer.title'), to: listPath }, { label: $t('customer.create') }]" />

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
