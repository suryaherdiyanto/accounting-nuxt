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
    fiscalMonthStart: string
    fiscalYearStart: string | number
    fiscalMonthEnd: string
    fiscalYearEnd: string | number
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
const monthOptions = computed(() => Array.from({ length: 12 }, (_, index) => String(index + 1))
    .map(value => ({ label: t(`months.${value}`), value })))

// The phone follows the selected country
const dialCode = computed(() => props.options.countries.find(country => country.value === model.value.countryId)?.dialCode)

// The last month of a 12 month period, e.g. 1/2026 ends in 12/2026 and 4/2026 in 3/2027
const defaultEnd = (month: string, year: string | number) => ({
    month: month === '1' ? '12' : String(Number(month) - 1),
    year: month === '1' || year === '' ? year : Number(year) + 1,
})

// The end follows the start, until it is changed to something other than 12 months
watch(() => [model.value.fiscalMonthStart, model.value.fiscalYearStart] as const, (start, oldStart) => {
    const oldEnd = defaultEnd(...oldStart)
    if (model.value.fiscalMonthEnd !== oldEnd.month || String(model.value.fiscalYearEnd) !== String(oldEnd.year)) return

    const end = defaultEnd(...start)
    model.value.fiscalMonthEnd = end.month
    model.value.fiscalYearEnd = end.year
})
</script>

<template>
    <form :id="id" novalidate @submit.prevent="$emit('submit')">
        <AppTextInput v-model="model.name" :label="$t('organization.name')" :placeholder="$t('organization.namePlaceholder')" maxlength="100" is-required :error-message="errors?.name" />

        <div class="grid gap-x-4 md:grid-cols-2">
            <AppSelect v-model="model.sectorId" :label="$t('organization.sector')" :placeholder="$t('organization.sectorPlaceholder')" :options="options.sectors" is-required :error-message="errors?.sectorId" />
            <AppSelect v-model="model.countryId" :label="$t('organization.country')" :placeholder="$t('organization.countryPlaceholder')" :options="options.countries" filterable is-required :error-message="errors?.countryId" />
            <AppSelect v-model="model.currencyId" :label="$t('organization.currency')" :placeholder="$t('organization.currencyPlaceholder')" :options="options.currencies" filterable is-required :error-message="errors?.currencyId" />
            <AppSelect v-model="model.timezoneId" :label="$t('organization.timezone')" :placeholder="$t('organization.timezonePlaceholder')" :options="options.timezones" filterable is-required :error-message="errors?.timezoneId" />
            <AppSelect v-model="model.fiscalMonthStart" :label="$t('organization.fiscalMonthStart')" :placeholder="$t('organization.monthPlaceholder')" :options="monthOptions" is-required :error-message="errors?.fiscalMonthStart" />
            <AppTextInput v-model="model.fiscalYearStart" type="number" :label="$t('organization.fiscalYearStart')" :placeholder="$t('organization.yearPlaceholder')" is-required :error-message="errors?.fiscalYearStart" />
            <AppSelect v-model="model.fiscalMonthEnd" :label="$t('organization.fiscalMonthEnd')" :placeholder="$t('organization.monthPlaceholder')" :options="monthOptions" is-required :error-message="errors?.fiscalMonthEnd" />
            <AppTextInput v-model="model.fiscalYearEnd" type="number" :label="$t('organization.fiscalYearEnd')" :placeholder="$t('organization.yearPlaceholder')" is-required :error-message="errors?.fiscalYearEnd" />
            <AppTextInput v-model="model.email" type="email" :label="$t('organization.email')" :placeholder="$t('organization.emailPlaceholder')" maxlength="255" :error-message="errors?.email" />
            <AppPhoneInput v-model="model.phone" :label="$t('organization.phone')" :placeholder="$t('organization.phonePlaceholder')" :default-dial-code="dialCode" :error-message="errors?.phone" />
        </div>

        <AppTextarea v-model="model.description" :label="$t('common.description')" :placeholder="$t('organization.descriptionPlaceholder')" maxlength="255" :error-message="errors?.description" />
    </form>
</template>
