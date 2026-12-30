<script setup lang="ts">
export type CustomerFormData = {
    name: string
    phone: string
    email: string
    address: string
}

defineProps<{
    id: string
    // field name -> message, as returned by the API
    errors?: Record<string, string>
}>()

defineEmits<{
    submit: []
}>()

const model = defineModel<CustomerFormData>({ required: true })
</script>

<template>
    <form :id="id" novalidate @submit.prevent="$emit('submit')">
        <AppTextInput v-model="model.name" :label="$t('customer.name')" :placeholder="$t('customer.namePlaceholder')" maxlength="255" is-required :error-message="errors?.name" />

        <div class="grid gap-x-4 md:grid-cols-2">
            <AppTextInput v-model="model.phone" type="tel" :label="$t('customer.phone')" :placeholder="$t('customer.phonePlaceholder')" maxlength="30" is-required :error-message="errors?.phone" />
            <AppTextInput v-model="model.email" type="email" :label="$t('customer.email')" :placeholder="$t('customer.emailPlaceholder')" maxlength="255" :error-message="errors?.email" />
        </div>

        <AppTextarea v-model="model.address" :label="$t('customer.address')" :placeholder="$t('customer.addressPlaceholder')" :error-message="errors?.address" />
    </form>
</template>
