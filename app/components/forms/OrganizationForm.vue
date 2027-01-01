<script setup lang="ts">
export type OrganizationFormData = {
    name: string
    description: string
    email: string
    phone: string
    sectorId: string
    countryId: string
    currencyId: string
    timezoneId: string
    fiscalDate: string | number
    fiscalMonth: string | number
}

type Option = { label: string, value: string }

const props = defineProps<{
    id: string
    options: { sectors: Option[], countries: (Option & { dialCode: string })[], currencies: Option[], timezones: Option[] }
    // field name -> message, as returned by the API
    errors?: Record<string, string>
}>()

defineEmits<{
    submit: []
}>()

const model = defineModel<OrganizationFormData>({ required: true })

const { t } = useI18n()
const dateOptions = Array.from({ length: 31 }, (_, index) => String(index + 1))
    .map(value => ({ label: value, value }))
const monthOptions = computed(() => Array.from({ length: 12 }, (_, index) => String(index + 1))
    .map(value => ({ label: t(`months.${value}`), value })))

// The phone follows the selected country
const dialCode = computed(() => props.options.countries.find(country => country.value === model.value.countryId)?.dialCode)
</script>

<template>
    <form :id="id" novalidate @submit.prevent="$emit('submit')">
        <AppTextInput v-model="model.name" :label="$t('organization.name')" :placeholder="$t('organization.namePlaceholder')" maxlength="100" is-required :error-message="errors?.name" />

        <div class="grid gap-x-4 md:grid-cols-2">
            <AppSelect v-model="model.sectorId" :label="$t('organization.sector')" :placeholder="$t('organization.sectorPlaceholder')" :options="options.sectors" is-required :error-message="errors?.sectorId" />
            <AppSelect v-model="model.countryId" :label="$t('organization.country')" :placeholder="$t('organization.countryPlaceholder')" :options="options.countries" filterable is-required :error-message="errors?.countryId" />
            <AppSelect v-model="model.currencyId" :label="$t('organization.currency')" :placeholder="$t('organization.currencyPlaceholder')" :options="options.currencies" filterable is-required :error-message="errors?.currencyId" />
            <AppSelect v-model="model.timezoneId" :label="$t('organization.timezone')" :placeholder="$t('organization.timezonePlaceholder')" :options="options.timezones" filterable is-required :error-message="errors?.timezoneId" />
            <AppSelect v-model="model.fiscalDate" :label="$t('organization.fiscalDate')" :placeholder="$t('organization.datePlaceholder')" :options="dateOptions" is-required :error-message="errors?.fiscalDate" />
            <AppSelect v-model="model.fiscalMonth" :label="$t('organization.fiscalMonth')" :placeholder="$t('organization.monthPlaceholder')" :options="monthOptions" is-required :error-message="errors?.fiscalMonth" />
            <AppTextInput v-model="model.email" type="email" :label="$t('organization.email')" :placeholder="$t('organization.emailPlaceholder')" maxlength="255" :error-message="errors?.email" />
            <AppPhoneInput v-model="model.phone" :label="$t('organization.phone')" :placeholder="$t('organization.phonePlaceholder')" :default-dial-code="dialCode" :error-message="errors?.phone" />
        </div>

        <AppTextarea v-model="model.description" :label="$t('common.description')" :placeholder="$t('organization.descriptionPlaceholder')" maxlength="255" :error-message="errors?.description" />
    </form>
</template>
