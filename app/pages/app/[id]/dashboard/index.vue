<script setup lang="ts">
const { t } = useI18n()
const config = useRuntimeConfig()
useHead({ title: () => `${config.public.appName} - ${t('nav.dashboard')}` })
</script>
<template>
    <AppPageTitle :text="$t('nav.dashboard')" />
</template>