<script setup lang="ts">
// Icon only button, the label shows up above it as a tooltip on hover / focus
defineOptions({ inheritAttrs: false })

withDefaults(defineProps<{
    icon: string
    label: string
    variant?: 'default' | 'danger'
}>(), {
    variant: 'default',
})

const variants = {
    default: 'hover:text-primary',
    danger: 'hover:text-danger',
}
</script>

<template>
    <span class="group relative inline-flex">
        <button
            type="button"
            :aria-label="label"
            v-bind="$attrs"
            :class="['btn size-8 text-default-500 hover:bg-default-100 dark:hover:bg-default-200 disabled:opacity-50', variants[variant]]"
        >
            <i :class="[icon, 'size-4']"></i>
        </button>
        <span
            role="tooltip"
            class="pointer-events-none absolute bottom-full start-1/2 z-10 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded bg-default-900 px-2 py-1 text-xs font-medium text-white opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
        >
            {{ label }}
        </span>
    </span>
</template>
