<script setup lang="ts">
const { locale } = useI18n()
useHead({ htmlAttrs: { lang: locale } })
</script>

<template>
  <div>
    <!-- throttle 0, so the bar also shows on fast page changes -->
    <NuxtLoadingIndicator color="var(--color-primary)" :throttle="0" />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
    <TheToaster />
  </div>
</template>
