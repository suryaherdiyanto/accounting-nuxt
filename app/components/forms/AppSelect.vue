<script setup lang="ts">
defineOptions({ inheritAttrs: false })

type Option = { label: string, value: string | number, disabled?: boolean }

const props = defineProps<{
    label?: string
    options: Option[]
    placeholder?: string
    errorMessage?: string
    isRequired?: boolean
    disabled?: boolean
    // Replaces the native select with an input that filters the options while typing
    filterable?: boolean
}>()

const model = defineModel<string | number>()
const id = useId()
const listId = `${id}-list`

const input = useTemplateRef<HTMLInputElement>('input')
const list = useTemplateRef<HTMLUListElement>('list')
const isOpen = ref(false)
const query = ref('')
const activeIndex = ref(-1)

// Ignores case, accents and punctuation, so "new york" finds "America/New_York"
const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

const selectedLabel = computed(() => props.options.find(option => option.value === model.value)?.label ?? '')
const filteredOptions = computed(() => {
    const words = normalize(query.value).split(' ')
    return props.options.filter((option) => {
        const label = normalize(option.label)
        return words.every(word => label.includes(word))
    })
})

function setActive(index: number) {
    activeIndex.value = index
    nextTick(() => list.value?.children[index]?.scrollIntoView({ block: 'nearest' }))
}

function open() {
    if (isOpen.value || props.disabled) return
    query.value = ''
    isOpen.value = true
    setActive(filteredOptions.value.findIndex(option => option.value === model.value))
}

function close() {
    isOpen.value = false
    query.value = ''
}

// Keeps the focus with the label selected, so typing again starts a new search
function closeAndSelectText() {
    close()
    nextTick(() => input.value?.select())
}

function choose(option?: Option) {
    if (!option || option.disabled) return
    model.value = option.value
    closeAndSelectText()
}

function onInput(event: Event) {
    query.value = (event.target as HTMLInputElement).value
    isOpen.value = true
    setActive(filteredOptions.value.findIndex(option => !option.disabled))
}

// Moves to the next option that isn't disabled, wrapping around at the ends
function move(step: 1 | -1) {
    if (!isOpen.value) return open()

    const count = filteredOptions.value.length
    let index = activeIndex.value < 0 && step < 0 ? 0 : activeIndex.value
    for (let i = 0; i < count; i++) {
        index = (index + step + count) % count
        if (!filteredOptions.value[index]!.disabled) return setActive(index)
    }
}

function onEnter(event: KeyboardEvent) {
    // While closed, enter submits the form as usual
    if (!isOpen.value) return
    event.preventDefault()
    choose(filteredOptions.value[activeIndex.value])
}

function onEscape(event: KeyboardEvent) {
    if (!isOpen.value) return
    // Only close the list, not the modal around it
    event.stopPropagation()
    closeAndSelectText()
}
</script>

<template>
    <div class="mb-3">
        <label v-if="props.label" :for="id" class="inline-block mb-2 font-medium">
            {{ props.label }} <span v-if="props.isRequired" class="text-danger">*</span>
        </label>
        <div v-if="props.filterable" class="relative">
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
                :value="isOpen ? query : selectedLabel"
                :placeholder="(isOpen && selectedLabel) || props.placeholder"
                :disabled="props.disabled"
                :required="props.isRequired"
                :aria-invalid="!!props.errorMessage"
                :class="['form-input pe-9', { '!border-danger': props.errorMessage }]"
                @focus="input?.select()"
                @click="open"
                @input="onInput"
                @blur="close"
                @keydown.down.prevent="move(1)"
                @keydown.up.prevent="move(-1)"
                @keydown.enter="onEnter"
                @keydown.esc="onEscape"
            >
            <i class="iconify lucide--chevron-down pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-default-500"></i>
            <!-- mousedown.prevent keeps the focus on the input, otherwise blur closes the list before the click -->
            <ul
                v-show="isOpen"
                :id="listId"
                ref="list"
                role="listbox"
                :aria-label="props.label"
                class="absolute inset-x-0 top-full z-30 mt-1 max-h-60 overflow-y-auto rounded border border-default-200 bg-card p-1 shadow-sm"
                @mousedown.prevent
            >
                <li
                    v-for="(option, index) in filteredOptions"
                    :id="`${listId}-${index}`"
                    :key="option.value"
                    role="option"
                    :aria-selected="option.value === model"
                    :aria-disabled="option.disabled"
                    :class="['flex items-center justify-between gap-2 rounded px-3 py-1.5 text-default-800', option.disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-default-100', { 'bg-default-100': index === activeIndex }]"
                    @click="choose(option)"
                >
                    {{ option.label }}
                    <i v-if="option.value === model" class="iconify lucide--check size-4 shrink-0 text-primary"></i>
                </li>
                <li v-if="!filteredOptions.length" role="presentation" class="px-3 py-1.5 text-default-500">{{ $t('select.empty') }}</li>
            </ul>
        </div>
        <select
            v-else
            :id="id"
            v-model="model"
            v-bind="$attrs"
            :disabled="props.disabled"
            :required="props.isRequired"
            :aria-invalid="!!props.errorMessage"
            :class="['form-input', { '!border-danger': props.errorMessage }]"
        >
            <option v-if="props.placeholder" value="" disabled>{{ props.placeholder }}</option>
            <option v-for="option in props.options" :key="option.value" :value="option.value" :disabled="option.disabled">
                {{ option.label }}
            </option>
        </select>
        <p v-if="props.errorMessage" class="mt-1 text-sm text-danger">{{ props.errorMessage }}</p>
    </div>
</template>
