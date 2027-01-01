<script setup lang="ts">
import type { VendorFormData } from '~/components/forms/VendorForm.vue'

const { t } = useI18n()
const getErrorMessage = useErrorMessage()
const config = useRuntimeConfig()
useHead({ title: () => `${config.public.appName} - ${t('vendor.create')}` })

const toast = useToast()
const { $csrfFetch } = useNuxtApp()
const { organization, appPath } = useOrganization()
// Fixed for as long as the page is open, switching organization opens a new page
const endpoint = `/api/organizations/${organization.value!.id}/vendors` as const
const listPath = appPath('/vendors')

const emptyForm = (): VendorFormData => ({ name: '', phone: '', email: '', address: '' })

const form = ref<VendorFormData>(emptyForm())
const formErrors = ref<Record<string, string>>({})
const saving = ref(false)

async function save(createNew = false) {
    if (saving.value) return
    saving.value = true
    formErrors.value = {}

    try {
        await $csrfFetch(endpoint, { method: 'POST', body: form.value })
        toast.success(t('vendor.created'))

        if (createNew) form.value = emptyForm()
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
        <AppPageTitle :text="$t('vendor.create')" />
        <AppBreadcrumb :items="[{ label: $t('nav.management') }, { label: $t('vendor.title'), to: listPath }, { label: $t('vendor.create') }]" />

        <AppCard :title="$t('vendor.create')">
            <VendorForm id="vendor-form" v-model="form" :errors="formErrors" @submit="save()" />

            <div class="mt-3 flex flex-wrap justify-end gap-2">
                <AppButton soft variant="secondary" :disabled="saving" @click="navigateTo(listPath)">{{ $t('common.back') }}</AppButton>
                <AppButton soft :disabled="saving" @click="save(true)">{{ $t('common.saveAndNew') }}</AppButton>
                <AppButton type="submit" form="vendor-form" :disabled="saving">{{ saving ? $t('common.saving') : $t('common.save') }}</AppButton>
            </div>
        </AppCard>
    </div>
</template>
