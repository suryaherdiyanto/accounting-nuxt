<script setup lang="ts">
defineOptions({ inheritAttrs: false })

type Option = { label: string, value: string | number }

const props = defineProps<{
    label?: string
    // What matches the search, the parent refreshes them on `search`
    options: Option[]
    placeholder?: string
    errorMessage?: string
    isRequired?: boolean
    disabled?: boolean
    // The options are being fetched or one is being created
    loading?: boolean
    // Offers to create what was typed when nothing has that name
    creatable?: boolean
}>()

const emit = defineEmits<{
    // Debounced while typing, right away when the list opens
    search: [query: string]
    create: [label: string]
}>()

// The whole options, so the selected ones keep their label while the search hides them
const model = defineModel<Option[]>({ default: () => [] })
const id = useId()
const listId = `${id}-list`

const input = useTemplateRef<HTMLInputElement>('input')
const list = useTemplateRef<HTMLUListElement>('list')
const isOpen = ref(false)
const query = ref('')
const activeIndex = ref(-1)
// Typed, but `search` is not emitted yet
const waiting = ref(false)

// Ignores case, accents and punctuation, the same as AppSelect
const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

const isSelected = (option: Option) => model.value.some(selected => selected.value === option.value)
const filteredOptions = computed(() => {
    const words = normalize(query.value).split(' ')
    return props.options.filter((option) => {
        const label = normalize(option.label)
        return words.every(word => label.includes(word))
    })
})
const busy = computed(() => waiting.value || props.loading)
// Only once the search is done, otherwise what already exists could be offered
const newLabel = computed(() => {
    const label = query.value.trim()
    if (!props.creatable || !label || busy.value) return ''

    const exists = [...props.options, ...model.value].some(option => option.label.toLowerCase() === label.toLowerCase())
    return exists ? '' : label
})
// The options, and the one to create at the end
const itemCount = computed(() => filteredOptions.value.length + (newLabel.value ? 1 : 0))

let searchTimer: ReturnType<typeof setTimeout> | undefined
onBeforeUnmount(() => clearTimeout(searchTimer))

function search() {
    clearTimeout(searchTimer)
    waiting.value = false
    emit('search', query.value.trim())
}

function setActive(index: number) {
    activeIndex.value = index
    nextTick(() => list.value?.children[index]?.scrollIntoView({ block: 'nearest' }))
}

// Starts at the first one again when the list changes under the typed text
watch(() => [...filteredOptions.value.map(option => option.value), newLabel.value].join(), () => {
    if (isOpen.value) setActive(itemCount.value && query.value ? 0 : -1)
})

function open() {
    if (isOpen.value || props.disabled) return
    isOpen.value = true
    activeIndex.value = -1
    search()
}

function close() {
    clearTimeout(searchTimer)
    waiting.value = false
    isOpen.value = false
    query.value = ''
}

// The list stays open to pick more
function toggle(option: Option) {
    model.value = isSelected(option)
        ? model.value.filter(selected => selected.value !== option.value)
        : [...model.value, { label: option.label, value: option.value }]
}

function remove(option: Option) {
    if (!props.disabled) model.value = model.value.filter(selected => selected.value !== option.value)
}

function create() {
    const label = newLabel.value
    if (!label) return

    query.value = ''
    search()
    emit('create', label)
}

function choose(index: number) {
    const option = filteredOptions.value[index]
    if (option) toggle(option)
    else if (index === filteredOptions.value.length) create()
}

function onInput(event: Event) {
    query.value = (event.target as HTMLInputElement).value
    isOpen.value = true
    waiting.value = true
    clearTimeout(searchTimer)
    searchTimer = setTimeout(search, 300)
}

// Wraps around at the ends
function move(step: 1 | -1) {
    if (!isOpen.value) return open()
    if (!itemCount.value) return

    const index = activeIndex.value < 0 && step < 0 ? 0 : activeIndex.value
    setActive((index + step + itemCount.value) % itemCount.value)
}

function onEnter(event: KeyboardEvent) {
    // While closed, enter submits the form as usual
    if (!isOpen.value) return
    event.preventDefault()
    choose(activeIndex.value)
}

function onEscape(event: KeyboardEvent) {
    if (!isOpen.value) return
    // Only close the list, not the modal around it
    event.stopPropagation()
    close()
}

// The whole box works as the input, and using it keeps the focus and the list as they are
function onBoxMousedown(event: MouseEvent) {
    const target = event.target as HTMLElement
    if (target === input.value) return
    event.preventDefault()
    // A remove button only removes
    if (target.closest('button') || props.disabled) return
    input.value?.focus()
    open()
}

function onBackspace() {
    const last = model.value.at(-1)
    if (!query.value && last) remove(last)
}
</script>

<template>
    <div class="mb-3">
        <label v-if="props.label" :for="id" class="inline-block mb-2 font-medium">
            {{ props.label }} <span v-if="props.isRequired" class="text-danger">*</span>
        </label>
        <div class="relative">
            <!-- Looks like `form-input`, with the selected ones and the input inside. `!` because `form-input` wins over utilities -->
            <div
                :class="[
                    'form-input !flex !h-auto min-h-9.25 flex-wrap items-center gap-1.5 !py-1 pe-9 focus-within:ring-[3px] focus-within:ring-default-300/30',
                    model.length ? 'ps-1.5' : 'ps-3',
                    props.errorMessage ? '!border-danger' : 'focus-within:!border-default-300',
                    props.disabled ? 'cursor-not-allowed opacity-70' : 'cursor-text',
                ]"
                @mousedown="onBoxMousedown"
            >
                <ul v-if="model.length" class="contents">
                    <li v-for="option in model" :key="option.value" class="inline-flex max-w-full items-center gap-1 rounded bg-primary/10 py-0.5 pe-1.5 ps-2.5 text-sm text-primary">
                        <span class="truncate">{{ option.label }}</span>
                        <button type="button" class="flex shrink-0 cursor-pointer disabled:cursor-not-allowed" :disabled="props.disabled" :aria-label="$t('select.remove', { name: option.label })" @click="remove(option)">
                            <i class="iconify lucide--x size-3.5"></i>
                        </button>
                    </li>
                </ul>
                <input
                    :id="id"
                    ref="input"
                    v-bind="$attrs"
                    type="text"
                    role="combobox"
                    autocomplete="off"
                    aria-autocomplete="list"
                    :aria-expanded="isOpen"
                    :aria-controls="listId"
                    :aria-activedescendant="isOpen && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined"
                    :value="query"
                    :placeholder="model.length ? undefined : props.placeholder"
                    :disabled="props.disabled"
                    :aria-invalid="!!props.errorMessage"
                    class="h-6 min-w-12 flex-1 border-0 bg-transparent p-0 text-default-800 outline-none placeholder:text-default-400 focus:ring-0 disabled:cursor-not-allowed"
                    @focus="open"
                    @click="open"
                    @input="onInput"
                    @blur="close"
                    @keydown.down.prevent="move(1)"
                    @keydown.up.prevent="move(-1)"
                    @keydown.enter="onEnter"
                    @keydown.esc="onEscape"
                    @keydown.delete="onBackspace"
                >
            </div>
            <i class="iconify lucide--chevron-down pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-default-500"></i>
            <!-- mousedown.prevent keeps the focus on the input, otherwise blur closes the list before the click -->
            <div v-show="isOpen" class="absolute inset-x-0 top-full z-30 mt-1 rounded border border-default-200 bg-card p-1 shadow-sm" @mousedown.prevent>
                <ul :id="listId" ref="list" role="listbox" aria-multiselectable="true" :aria-label="props.label" class="max-h-60 overflow-y-auto">
                    <li
                        v-for="(option, index) in filteredOptions"
                        :id="`${listId}-${index}`"
                        :key="option.value"
                        role="option"
                        :aria-selected="isSelected(option)"
                        :class="['flex cursor-pointer items-center justify-between gap-2 rounded px-3 py-1.5 text-default-800 hover:bg-default-100', { 'bg-default-100': index === activeIndex }]"
                        @click="choose(index)"
                    >
                        {{ option.label }}
                        <i v-if="isSelected(option)" class="iconify lucide--check size-4 shrink-0 text-primary"></i>
                    </li>
                    <li
                        v-if="newLabel"
                        :id="`${listId}-${filteredOptions.length}`"
                        role="option"
                        aria-selected="false"
                        :class="['flex cursor-pointer items-center gap-2 rounded px-3 py-1.5 text-primary hover:bg-default-100', { 'bg-default-100': filteredOptions.length === activeIndex }]"
                        @click="create"
                    >
                        <i class="iconify lucide--plus size-4 shrink-0"></i>
                        {{ $t('select.create', { name: newLabel }) }}
                    </li>
                </ul>
                <p v-if="busy" class="px-3 py-1.5 text-default-500">{{ $t('select.loading') }}</p>
                <p v-else-if="!itemCount" class="px-3 py-1.5 text-default-500">{{ $t('select.empty') }}</p>
            </div>
        </div>
        <p v-if="props.errorMessage" class="mt-1 text-sm text-danger">{{ props.errorMessage }}</p>
    </div>
</template>
