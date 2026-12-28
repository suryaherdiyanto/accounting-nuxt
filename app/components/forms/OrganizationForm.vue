<script setup lang="ts">
export type OrganizationFormData = {
    name: string
    description: string
    email: string
    phone: string
    sector_id: string
    country_id: string
    currency_id: string
    timezone_id: string
    fiscal_month_start: string
    fiscal_year_start: string | number
    fiscal_month_end: string
    fiscal_year_end: string | number
}

type Option = { label: string, value: string }

defineProps<{
    id: string
    options: { sectors: Option[], countries: Option[], currencies: Option[], timezones: Option[] }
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

// The last month of a 12 month period, e.g. 1/2026 ends in 12/2026 and 4/2026 in 3/2027
const defaultEnd = (month: string, year: string | number) => ({
    month: month === '1' ? '12' : String(Number(month) - 1),
    year: month === '1' || year === '' ? year : Number(year) + 1,
})

// The end follows the start, until it is changed to something other than 12 months
watch(() => [model.value.fiscal_month_start, model.value.fiscal_year_start] as const, (start, oldStart) => {
    const oldEnd = defaultEnd(...oldStart)
    if (model.value.fiscal_month_end !== oldEnd.month || String(model.value.fiscal_year_end) !== String(oldEnd.year)) return

    const end = defaultEnd(...start)
    model.value.fiscal_month_end = end.month
    model.value.fiscal_year_end = end.year
})
</script>

<template>
    <form :id="id" novalidate @submit.prevent="$emit('submit')">
        <AppTextInput v-model="model.name" :label="$t('organization.name')" :placeholder="$t('organization.namePlaceholder')" maxlength="100" is-required :error-message="errors?.name" />

        <div class="grid gap-x-4 md:grid-cols-2">
            <AppSelect v-model="model.sector_id" :label="$t('organization.sector')" :placeholder="$t('organization.sectorPlaceholder')" :options="options.sectors" is-required :error-message="errors?.sector_id" />
            <AppSelect v-model="model.country_id" :label="$t('organization.country')" :placeholder="$t('organization.countryPlaceholder')" :options="options.countries" filterable is-required :error-message="errors?.country_id" />
            <AppSelect v-model="model.currency_id" :label="$t('organization.currency')" :placeholder="$t('organization.currencyPlaceholder')" :options="options.currencies" filterable is-required :error-message="errors?.currency_id" />
            <AppSelect v-model="model.timezone_id" :label="$t('organization.timezone')" :placeholder="$t('organization.timezonePlaceholder')" :options="options.timezones" filterable is-required :error-message="errors?.timezone_id" />
            <AppSelect v-model="model.fiscal_month_start" :label="$t('organization.fiscalMonthStart')" :placeholder="$t('organization.monthPlaceholder')" :options="monthOptions" is-required :error-message="errors?.fiscal_month_start" />
            <AppTextInput v-model="model.fiscal_year_start" type="number" :label="$t('organization.fiscalYearStart')" :placeholder="$t('organization.yearPlaceholder')" is-required :error-message="errors?.fiscal_year_start" />
            <AppSelect v-model="model.fiscal_month_end" :label="$t('organization.fiscalMonthEnd')" :placeholder="$t('organization.monthPlaceholder')" :options="monthOptions" is-required :error-message="errors?.fiscal_month_end" />
            <AppTextInput v-model="model.fiscal_year_end" type="number" :label="$t('organization.fiscalYearEnd')" :placeholder="$t('organization.yearPlaceholder')" is-required :error-message="errors?.fiscal_year_end" />
            <AppTextInput v-model="model.email" type="email" :label="$t('organization.email')" :placeholder="$t('organization.emailPlaceholder')" maxlength="255" :error-message="errors?.email" />
            <AppTextInput v-model="model.phone" type="tel" :label="$t('organization.phone')" :placeholder="$t('organization.phonePlaceholder')" maxlength="20" :error-message="errors?.phone" />
        </div>

        <AppTextarea v-model="model.description" :label="$t('common.description')" :placeholder="$t('organization.descriptionPlaceholder')" maxlength="255" :error-message="errors?.description" />
    </form>
</template>
