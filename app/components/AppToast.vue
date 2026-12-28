<script setup lang="ts">
import type { ToastVariant } from '~/composables/useToast'

const props = withDefaults(defineProps<{
    message: string
    title?: string
    variant?: ToastVariant
}>(), {
    variant: 'info',
})

defineEmits<{
    close: []
}>()

// The tint is mixed into the card color, a see-through toast would show the modal backdrop behind it
const styles: Record<ToastVariant, string> = {
    success: 'border-success/30 bg-[color-mix(in_oklab,var(--color-success)_10%,var(--color-card))] text-success',
    danger: 'border-danger/30 bg-[color-mix(in_oklab,var(--color-danger)_10%,var(--color-card))] text-danger',
    warning: 'border-warning/30 bg-[color-mix(in_oklab,var(--color-warning)_10%,var(--color-card))] text-warning',
    info: 'border-info/30 bg-[color-mix(in_oklab,var(--color-info)_10%,var(--color-card))] text-info',
}
</script>

<template>
    <div role="alert" class="flex items-start gap-3 w-80 rounded-md border p-4 shadow-lg" :class="styles[props.variant]">
        <div class="flex-1 text-sm">
            <p v-if="title" class="font-semibold">{{ title }}</p>
            <p :class="title ? 'mt-1' : ''">{{ message }}</p>
        </div>
        <button type="button" :aria-label="$t('common.close')" class="shrink-0 opacity-70 hover:opacity-100" @click="$emit('close')">
            &times;
        </button>
    </div>
</template>
