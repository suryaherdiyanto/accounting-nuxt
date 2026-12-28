<script setup lang="ts">
const props = withDefaults(defineProps<{
    title: string
    size?: 'sm' | 'md' | 'lg'
    // Disable closing by Escape / clicking the backdrop (e.g. while saving)
    persistent?: boolean
}>(), {
    size: 'md',
})

const open = defineModel<boolean>({ default: false })

const titleId = useId()
const panel = ref<HTMLElement>()

const sizes = {
    sm: 'sm:max-w-sm',
    md: 'sm:max-w-lg',
    lg: 'sm:max-w-3xl',
}

function close() {
    if (!props.persistent) open.value = false
}

watch(open, (value) => {
    if (value) nextTick(() => panel.value?.focus())
})
</script>

<template>
    <Teleport to="body">
        <!-- The backdrop fades, the panel inside it zooms -->
        <Transition
            enter-active-class="transition duration-200 ease-out [&_[role=dialog]]:transition [&_[role=dialog]]:duration-200 [&_[role=dialog]]:ease-out"
            enter-from-class="opacity-0 [&_[role=dialog]]:scale-90"
            leave-active-class="transition duration-150 ease-in [&_[role=dialog]]:transition [&_[role=dialog]]:duration-150 [&_[role=dialog]]:ease-in"
            leave-to-class="opacity-0 [&_[role=dialog]]:scale-90"
        >
            <div
                v-if="open"
                class="fixed inset-0 z-80 overflow-y-auto bg-default-900/50"
                @click.self="close"
                @keydown.esc="close"
            >
                <div :class="['pointer-events-none m-3 flex min-h-[calc(100%-1.5rem)] items-center sm:mx-auto sm:w-full', sizes[size]]">
                    <div
                        ref="panel"
                        role="dialog"
                        aria-modal="true"
                        :aria-labelledby="titleId"
                        tabindex="-1"
                        class="pointer-events-auto flex w-full flex-col rounded-md border border-default-200 bg-card shadow-2xs outline-none dark:border-white/14"
                    >
                        <div class="flex items-center justify-between border-b border-default-200 p-4 dark:border-white/14">
                            <h3 :id="titleId" class="text-base font-bold text-default-800">{{ title }}</h3>
                            <button type="button" :aria-label="$t('common.close')" :disabled="persistent" @click="close">
                                <i class="iconify lucide--x size-4"></i>
                            </button>
                        </div>

                        <div class="overflow-y-auto p-4">
                            <slot />
                        </div>

                        <div v-if="$slots.footer" class="mt-auto flex items-center justify-end gap-2 border-t border-default-200 p-4 dark:border-white/14">
                            <slot name="footer" />
                        </div>
                    </div>
                </div>
            </div>
        </Transition>
    </Teleport>
</template>
