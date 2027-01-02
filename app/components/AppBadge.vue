<script setup lang="ts">
type Variant = 'primary' | 'secondary' | 'success' | 'info' | 'warning' | 'danger'

const props = withDefaults(defineProps<{
    variant?: Variant
}>(), {
    variant: 'info',
})

// Full class strings so Tailwind can detect them
const variants: Record<Variant, string> = {
    primary: 'bg-primary/10 text-primary',
    secondary: 'bg-secondary/10 text-secondary',
    success: 'bg-success/10 text-success',
    info: 'bg-info/10 text-info',
    warning: 'bg-warning/10 text-warning',
    danger: 'bg-danger/10 text-danger',
}
</script>

<template>
    <span :class="['inline-block rounded px-2.5 py-0.5 text-xs font-medium', variants[props.variant]]">
        <slot />
    </span>
</template>
