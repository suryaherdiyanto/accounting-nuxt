<script setup lang="ts">
const props = withDefaults(defineProps<{
    totalPages: number
    total: number
    perPage?: number
}>(), {
    perPage: 15,
})

const page = defineModel<number>('page', { default: 1 })

const from = computed(() => (props.total === 0 ? 0 : (page.value - 1) * props.perPage + 1))
const to = computed(() => Math.min(page.value * props.perPage, props.total))

// First, last, current and its neighbours, gaps become an ellipsis (null)
const pages = computed<(number | null)[]>(() => {
    const keep = new Set([1, props.totalPages, page.value - 1, page.value, page.value + 1])
    const result: (number | null)[] = []
    let previous = 0

    for (const p of [...keep].filter(p => p >= 1 && p <= props.totalPages).sort((a, b) => a - b)) {
        if (p - previous > 1) result.push(null)
        result.push(p)
        previous = p
    }

    return result
})

function go(target: number) {
    if (target >= 1 && target <= props.totalPages && target !== page.value) page.value = target
}
</script>

<template>
    <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm text-default-500">{{ $t('pagination.summary', { from, to, total }) }}</p>

        <nav v-if="totalPages > 1" class="flex flex-wrap items-center gap-2" :aria-label="$t('pagination.label')">
            <button type="button" class="btn btn-icon disabled:opacity-50" :aria-label="$t('pagination.previous')" :disabled="page <= 1" @click="go(page - 1)">
                <i class="iconify lucide--chevron-left size-4"></i>
            </button>

            <template v-for="(p, index) in pages" :key="index">
                <span v-if="p === null" class="px-1 text-default-500">…</span>
                <button
                    v-else
                    type="button"
                    :class="['btn btn-icon', p === page ? 'text-primary font-semibold' : 'hover:text-primary']"
                    :aria-current="p === page ? 'page' : undefined"
                    @click="go(p)"
                >
                    {{ p }}
                </button>
            </template>

            <button type="button" class="btn btn-icon disabled:opacity-50" :aria-label="$t('pagination.next')" :disabled="page >= totalPages" @click="go(page + 1)">
                <i class="iconify lucide--chevron-right size-4"></i>
            </button>
        </nav>
    </div>
</template>
