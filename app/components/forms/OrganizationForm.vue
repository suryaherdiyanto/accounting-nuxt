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

const monthOptions = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
    .map((label, index) => ({ label, value: String(index + 1) }))
</script>

<template>
    <form :id="id" novalidate @submit.prevent="$emit('submit')">
        <AppTextInput v-model="model.name" label="Nama Organisasi" placeholder="Contoh: PT Maju Bersama" maxlength="100" is-required :error-message="errors?.name" />

        <div class="grid gap-x-4 md:grid-cols-2">
            <AppSelect v-model="model.sector_id" label="Sektor Bisnis" placeholder="Pilih sektor bisnis" :options="options.sectors" is-required :error-message="errors?.sector_id" />
            <AppSelect v-model="model.country_id" label="Negara" placeholder="Pilih negara" :options="options.countries" is-required :error-message="errors?.country_id" />
            <AppSelect v-model="model.currency_id" label="Mata Uang" placeholder="Pilih mata uang" :options="options.currencies" is-required :error-message="errors?.currency_id" />
            <AppSelect v-model="model.timezone_id" label="Zona Waktu" placeholder="Pilih zona waktu" :options="options.timezones" is-required :error-message="errors?.timezone_id" />
            <AppSelect v-model="model.fiscal_month_start" label="Bulan Awal Fiskal" placeholder="Pilih bulan" :options="monthOptions" is-required :error-message="errors?.fiscal_month_start" />
            <AppTextInput v-model="model.fiscal_year_start" type="number" label="Tahun Awal Fiskal" placeholder="Contoh: 2026" is-required :error-message="errors?.fiscal_year_start" />
            <AppTextInput v-model="model.email" type="email" label="Email" placeholder="Contoh: info@perusahaan.com" maxlength="255" :error-message="errors?.email" />
            <AppTextInput v-model="model.phone" type="tel" label="Nomor Telepon" placeholder="Contoh: +62 21 1234567" maxlength="20" :error-message="errors?.phone" />
        </div>

        <AppTextarea v-model="model.description" label="Deskripsi" placeholder="Jelaskan organisasi Anda" maxlength="255" :error-message="errors?.description" />
    </form>
</template>
