<script setup lang="ts">
export type BreadcrumbItem = {
    label: string
    to?: string
}

defineProps<{
    items: BreadcrumbItem[]
}>()
</script>

<template>
    <nav :aria-label="$t('common.breadcrumb')" class="mb-4">
        <ol class="flex items-center whitespace-nowrap text-sm">
            <li v-for="(item, index) in items" :key="index" class="inline-flex items-center">
                <template v-if="index < items.length - 1">
                    <NuxtLink v-if="item.to" :to="item.to" class="text-default-500 hover:text-primary">{{ item.label }}</NuxtLink>
                    <span v-else class="text-default-500">{{ item.label }}</span>
                    <i class="iconify tabler--chevron-right mx-1.5 size-3 text-default-500"></i>
                </template>
                <span v-else class="truncate text-default-700" aria-current="page">{{ item.label }}</span>
            </li>
        </ol>
    </nav>
</template>
