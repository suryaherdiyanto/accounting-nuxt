<script setup lang="ts">
import type { OrganizationFormData } from '~/components/forms/OrganizationForm.vue'

const config = useRuntimeConfig()
useHead({ title: config.public.appName + ' - Buat Organisasi' })

const toast = useToast()
const { $csrfFetch } = useNuxtApp()

const { data: options } = await useFetch('/api/organizations/options', {
    default: () => ({ sectors: [], countries: [], currencies: [], timezones: [] }),
})

const form = ref<OrganizationFormData>({
    name: '',
    description: '',
    email: '',
    phone: '',
    sector_id: '',
    country_id: '',
    currency_id: '',
    timezone_id: '',
    fiscal_month_start: '1',
    fiscal_year_start: new Date().getFullYear(),
    fiscal_month_end: '12',
    fiscal_year_end: new Date().getFullYear(),
})
const formErrors = ref<Record<string, string>>({})
const saving = ref(false)

async function save() {
    saving.value = true
    formErrors.value = {}

    try {
        const { id } = await $csrfFetch<{ id: string }>('/api/organizations', { method: 'POST', body: form.value })
        toast.success('Organisasi berhasil dibuat')
        await navigateTo(`/app/${id}/dashboard`)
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
        <AppPageTitle text="Buat Organisasi" />
        <AppBreadcrumb :items="[{ label: 'Organisasi', to: '/organizations' }, { label: 'Buat Organisasi' }]" />

        <AppCard title="Data Organisasi">
            <OrganizationForm id="organization-form" v-model="form" :options="options" :errors="formErrors" @submit="save" />

            <div class="mt-3 flex justify-end">
                <AppButton type="submit" form="organization-form" :disabled="saving">{{ saving ? 'Menyimpan...' : 'Simpan' }}</AppButton>
            </div>
        </AppCard>
    </div>
</template>
