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

const { t } = useI18n()
const accountTypeOptions = computed(() => accountTypes.map(value => ({ value, label: t(`coa.types.${value}`) })))

const model = defineModel<CoaFormData>({ required: true })
</script>

<template>
    <form :id="id" novalidate @submit.prevent="$emit('submit')">
        <AppTextInput v-model="model.code" :label="$t('coa.codeLabel')" :placeholder="$t('coa.codePlaceholder')" is-required :error-message="errors?.code" />
        <AppTextInput v-model="model.name" :label="$t('coa.name')" :placeholder="$t('coa.namePlaceholder')" is-required :error-message="errors?.name" />
        <AppSelect
            v-model="model.account_type"
            :label="$t('coa.type')"
            :placeholder="$t('coa.typePlaceholder')"
            :options="accountTypeOptions"
            is-required
            :error-message="errors?.account_type"
        />
    </form>
</template>
