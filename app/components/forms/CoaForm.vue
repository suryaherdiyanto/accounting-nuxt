<script setup lang="ts">
export type CoaFormData = {
    code: string
    name: string
    account_type: AccountType | ''
}

defineProps<{
    id: string
    // field name -> message, as returned by the API
    errors?: Record<string, string>
}>()

defineEmits<{
    submit: []
}>()

const model = defineModel<CoaFormData>({ required: true })
</script>

<template>
    <form :id="id" novalidate @submit.prevent="$emit('submit')">
        <AppTextInput v-model="model.code" label="Kode Akun" placeholder="Contoh: 1000" is-required :error-message="errors?.code" />
        <AppTextInput v-model="model.name" label="Nama Akun" placeholder="Contoh: Kas" is-required :error-message="errors?.name" />
        <AppSelect
            v-model="model.account_type"
            label="Tipe Akun"
            placeholder="Pilih tipe akun"
            :options="accountTypeOptions"
            is-required
            :error-message="errors?.account_type"
        />
    </form>
</template>
