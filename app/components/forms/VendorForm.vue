<script setup lang="ts">
export type VendorFormData = {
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

const model = defineModel<VendorFormData>({ required: true })
</script>

<template>
    <form :id="id" novalidate @submit.prevent="$emit('submit')">
        <AppTextInput v-model="model.name" :label="$t('vendor.name')" :placeholder="$t('vendor.namePlaceholder')" maxlength="255" is-required :error-message="errors?.name" />

        <div class="grid gap-x-4 md:grid-cols-2">
            <AppTextInput v-model="model.phone" type="tel" :label="$t('vendor.phone')" :placeholder="$t('vendor.phonePlaceholder')" maxlength="30" is-required :error-message="errors?.phone" />
            <AppTextInput v-model="model.email" type="email" :label="$t('vendor.email')" :placeholder="$t('vendor.emailPlaceholder')" maxlength="255" :error-message="errors?.email" />
        </div>

        <AppTextarea v-model="model.address" :label="$t('vendor.address')" :placeholder="$t('vendor.addressPlaceholder')" :error-message="errors?.address" />
    </form>
</template>
