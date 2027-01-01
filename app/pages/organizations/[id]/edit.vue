<script setup lang="ts">
import type { OrganizationFormData } from '~/components/forms/OrganizationForm.vue'

const { t } = useI18n()
const getErrorMessage = useErrorMessage()
const config = useRuntimeConfig()
useHead({ title: () => `${config.public.appName} - ${t('organization.edit')}` })

const toast = useToast()
const { $csrfFetch } = useNuxtApp()
const { organization: current } = useOrganization()
const { user } = useUserSession()
const id = String((useRoute().params as { id: string }).id)

type OrganizationDetail = Omit<OrganizationFormData, 'description' | 'email' | 'phone'>
    & Record<'description' | 'email' | 'phone', string | null>
    & { id: string, userId: string, country: object | null, currency: object | null }

const [{ data: organization, error }, { data: options }] = await Promise.all([
    useFetch<OrganizationDetail>(`/api/organizations/${id}`),
    useFetch('/api/organizations/options', {
        default: () => ({ sectors: [], countries: [], currencies: [], timezones: [] }),
    }),
])

// Members can open the organization, but only its owner can edit it
if (!organization.value || organization.value.userId !== user.value?.id) {
    const statusCode = error.value?.statusCode ?? 404
    throw createError({ statusCode, message: statusCode === 404 ? t('errors.organization.notFound') : getErrorMessage(error.value), fatal: true })
}

const { id: _id, userId: _userId, country: _country, currency: _currency, ...detail } = organization.value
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
        toast.success(t('organization.updated'))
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
        <AppPageTitle :text="$t('organization.edit')" />
        <AppBreadcrumb :items="[{ label: $t('organization.title'), to: '/organizations' }, { label: $t('organization.edit') }]" />

        <AppCard :title="$t('organization.data')">
            <OrganizationForm id="organization-form" v-model="form" :options="options" :errors="formErrors" @submit="save" />

            <div class="mt-3 flex justify-end gap-2">
                <AppButton soft variant="secondary" :disabled="saving" @click="navigateTo('/organizations')">{{ $t('common.back') }}</AppButton>
                <AppButton type="submit" form="organization-form" :disabled="saving">{{ saving ? $t('common.saving') : $t('common.save') }}</AppButton>
            </div>
        </AppCard>
    </div>
</template>
