<script setup lang="ts">
// Renders a <th> when `header` is set, otherwise a <td> (Bordered Table style)
defineProps<{
    header?: boolean
}>()
</script>

<template>
    <th v-if="header" class="px-3.5 py-2.5 font-semibold border border-default-200 dark:border-white/14">
        <slot />
    </th>
    <td v-else class="px-3.5 py-2.5 border border-default-200 dark:border-white/14">
        <slot />
    </td>
</template>
