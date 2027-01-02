<script setup lang="ts" generic="T extends Record<string, any>">
const props = withDefaults(defineProps<{
    columns: TableColumn[]
    rows: T[]
    rowKey?: string
    selectable?: boolean
    searchable?: boolean
    searchPlaceholder?: string
    // Current keyword, used to prefill the search input
    search?: string
    // Current order, used to show the active indicator on the header
    order?: TableOrder | null
    loading?: boolean
    emptyText?: string
}>(), {
    rowKey: 'id',
    selectable: false,
    searchable: true,
    search: '',
    order: null,
    loading: false,
})

const emit = defineEmits<{
    search: [keyword: string]
    // null means the order has been cleared
    order: [order: TableOrder | null]
}>()

// Selected row data, use `v-model:selected`
const selected = defineModel<T[]>('selected', { default: () => [] })

defineSlots<{
    [cell: `cell-${string}`]: (props: { row: T, value: unknown, index: number }) => any
    empty?: () => any
    // Placed in line with the search bar
    filters?: () => any
}>()

/* Search (debounced 300ms) */
const keyword = ref(props.search)
// Last keyword emitted or received, so a keyword coming from the parent isn't emitted back
let applied = props.search
let searchTimer: ReturnType<typeof setTimeout> | undefined

watch(keyword, (value) => {
    clearTimeout(searchTimer)
    if (value === applied) return

    searchTimer = setTimeout(() => {
        applied = value
        emit('search', value)
    }, 300)
})
// Changed from outside, e.g. the browser back button
watch(() => props.search, (value) => {
    if (value === applied) return

    clearTimeout(searchTimer)
    applied = value
    keyword.value = value
})
onBeforeUnmount(() => clearTimeout(searchTimer))

/* Order: asc -> desc -> cleared */
const currentOrder = ref<TableOrder | null>(props.order)
watch(() => props.order, (value) => { currentOrder.value = value })

function toggleOrder(column: TableColumn) {
    if (!column.sortable) return

    const active = currentOrder.value?.column === column.key ? currentOrder.value.direction : null
    currentOrder.value = active === null
        ? { column: column.key, direction: 'asc' }
        : active === 'asc'
            ? { column: column.key, direction: 'desc' }
            : null

    emit('order', currentOrder.value)
}

function ariaSort(column: TableColumn) {
    if (!column.sortable) return undefined
    if (currentOrder.value?.column !== column.key) return 'none'
    return currentOrder.value.direction === 'asc' ? 'ascending' : 'descending'
}

/* Selection */
const keyOf = (row: T) => row[props.rowKey]

const isSelected = (row: T) => selected.value.some(item => keyOf(item) === keyOf(row))

const allSelected = computed(() => props.rows.length > 0 && props.rows.every(isSelected))
const someSelected = computed(() => !allSelected.value && props.rows.some(isSelected))

function toggleRow(row: T) {
    selected.value = isSelected(row)
        ? selected.value.filter(item => keyOf(item) !== keyOf(row))
        : [...selected.value, row]
}

function toggleAll() {
    const pageKeys = new Set(props.rows.map(keyOf))
    // Only touch the rows on the current page, keep selections made on other pages
    selected.value = allSelected.value
        ? selected.value.filter(item => !pageKeys.has(keyOf(item)))
        : [...selected.value.filter(item => !pageKeys.has(keyOf(item))), ...props.rows]
}

const colspan = computed(() => props.columns.length + (props.selectable ? 1 : 0))
</script>

<template>
    <div>
        <!-- The filters and the search bar share a row, aligned on their inputs. The search stays on the far right -->
        <div v-if="searchable || $slots.filters" class="flex flex-wrap items-end gap-x-3 mb-1">
            <slot name="filters" />

            <div v-if="searchable" class="relative w-full sm:w-64 sm:ms-auto mb-3">
                <i class="iconify tabler--search absolute start-3 top-1/2 -translate-y-1/2 text-base text-default-500"></i>
                <input
                    v-model="keyword"
                    type="search"
                    class="form-input ps-9"
                    :placeholder="searchPlaceholder ?? $t('table.searchPlaceholder')"
                    :aria-label="$t('table.search')"
                >
            </div>
        </div>

        <div class="overflow-x-auto">
            <table class="w-full">
                <thead class="text-left">
                    <AppTableRow>
                        <AppTableCol v-if="selectable" header class="w-10">
                            <input
                                type="checkbox"
                                class="form-checkbox"
                                :aria-label="$t('table.selectAll')"
                                :checked="allSelected"
                                :indeterminate="someSelected"
                                :disabled="!rows.length"
                                @change="toggleAll"
                            >
                        </AppTableCol>

                        <AppTableCol
                            v-for="column in columns"
                            :key="column.key"
                            header
                            :class="column.class"
                            :aria-sort="ariaSort(column)"
                        >
                            <button
                                v-if="column.sortable"
                                type="button"
                                class="inline-flex items-center gap-1.5 font-semibold hover:text-primary"
                                @click="toggleOrder(column)"
                            >
                                {{ column.label }}
                                <i
                                    v-if="currentOrder?.column === column.key && currentOrder.direction === 'asc'"
                                    class="iconify lucide--arrow-up size-3.5 text-primary"
                                ></i>
                                <i
                                    v-else-if="currentOrder?.column === column.key && currentOrder.direction === 'desc'"
                                    class="iconify lucide--arrow-down size-3.5 text-primary"
                                ></i>
                                <i v-else class="iconify lucide--chevrons-up-down size-3.5 text-default-400"></i>
                            </button>
                            <template v-else>{{ column.label }}</template>
                        </AppTableCol>
                    </AppTableRow>
                </thead>

                <tbody>
                    <AppTableRow v-if="loading">
                        <AppTableCol :colspan class="text-center text-default-500">{{ $t('table.loading') }}</AppTableCol>
                    </AppTableRow>

                    <AppTableRow v-else-if="!rows.length">
                        <AppTableCol :colspan class="text-center text-default-500">
                            <slot name="empty">{{ emptyText ?? $t('table.empty') }}</slot>
                        </AppTableCol>
                    </AppTableRow>

                    <template v-else>
                        <AppTableRow v-for="(row, index) in rows" :key="keyOf(row)" :selected="isSelected(row)">
                            <AppTableCol v-if="selectable">
                                <input
                                    type="checkbox"
                                    class="form-checkbox"
                                    :aria-label="$t('table.selectRow')"
                                    :checked="isSelected(row)"
                                    @change="toggleRow(row)"
                                >
                            </AppTableCol>

                            <AppTableCol v-for="column in columns" :key="column.key" :class="column.class">
                                <slot :name="`cell-${column.key}`" :row="row" :value="row[column.key]" :index="index">
                                    {{ row[column.key] }}
                                </slot>
                            </AppTableCol>
                        </AppTableRow>
                    </template>
                </tbody>
            </table>
        </div>
    </div>
</template>
