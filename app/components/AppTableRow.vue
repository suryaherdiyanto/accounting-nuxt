<script setup lang="ts">
defineProps<{
    selected?: boolean
}>()
</script>

<template>
    <tr :class="{ 'bg-primary/5': selected }">
        <slot />
    </tr>
</template>
