<script setup lang="ts">
import type { OrganizationFormData } from '~/components/forms/OrganizationForm.vue'

const config = useRuntimeConfig()
useHead({ title: config.public.appName + ' - Ubah Organisasi' })

const toast = useToast()
const { $csrfFetch } = useNuxtApp()
const { organization: current } = useOrganization()
const id = String((useRoute().params as { id: string }).id)

type OrganizationDetail = Record<Exclude<keyof OrganizationFormData, 'description' | 'email' | 'phone'>, string>
    & Record<'description' | 'email' | 'phone', string | null>
    & { id: string, is_owner: boolean }

const [{ data: organization, error }, { data: options }] = await Promise.all([
    useFetch<OrganizationDetail>(`/api/organizations/${id}`),
    useFetch('/api/organizations/options', {
        default: () => ({ sectors: [], countries: [], currencies: [], timezones: [] }),
    }),
])

// Members can open the organization, but only its owner can edit it
if (!organization.value?.is_owner) {
    const statusCode = error.value?.statusCode ?? 404
    throw createError({ statusCode, message: statusCode === 404 ? 'Organisasi tidak ditemukan' : getErrorMessage(error.value), fatal: true })
}

const { id: _id, is_owner: _isOwner, ...detail } = organization.value
const form = ref<OrganizationFormData>({
    ...detail,
    description: detail.description ?? '',
    email: detail.email ?? '',
    phone: detail.phone ?? '',
})
const formErrors = ref<Record<string, string>>({})
const saving = ref(false)

async function save() {
    saving.value = true
    formErrors.value = {}

    try {
        await $csrfFetch(`/api/organizations/${id}`, { method: 'PUT', body: form.value })
        // So the topbar gets the new name the next time it is opened
        if (current.value?.id === id) current.value = null
        toast.success('Organisasi berhasil diperbarui')
        await navigateTo('/organizations')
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
        <AppPageTitle text="Ubah Organisasi" />
        <AppBreadcrumb :items="[{ label: 'Organisasi', to: '/organizations' }, { label: 'Ubah Organisasi' }]" />

        <AppCard title="Data Organisasi">
            <OrganizationForm id="organization-form" v-model="form" :options="options" :errors="formErrors" @submit="save" />

            <div class="mt-3 flex justify-end gap-2">
                <AppButton soft variant="secondary" :disabled="saving" @click="navigateTo('/organizations')">Kembali</AppButton>
                <AppButton type="submit" form="organization-form" :disabled="saving">{{ saving ? 'Menyimpan...' : 'Simpan' }}</AppButton>
            </div>
        </AppCard>
    </div>
</template>
