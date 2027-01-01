<script setup lang="ts">
const props = defineProps<{
    label?: string
    placeholder?: string
    errorMessage?: string
    isRequired?: boolean
    disabled?: boolean
    readonly?: boolean
    // Of the organization's country when not given
    defaultDialCode?: string
}>()

// The full number with its dial code, e.g. '+628127773000', or '' when empty.
// A saved value in another format is shown converted, but kept until it is edited
const model = defineModel<string>({ default: '' })

const { data: countries } = useFetch('/api/countries/dial-codes', { key: 'dial-codes', default: () => [] })

const { organization } = useOrganization()
const fallbackCode = computed(() => props.defaultDialCode || organization.value?.dialCode || '+62')

const dialCode = ref(fallbackCode.value)
// The part after the dial code. Starts with '+' while it is an international number with an unknown dial code
const number = ref('')

// The selected and the default code are always listed, also while the countries are still loading
const options = computed(() => {
    const list = countries.value.map(({ dialCode, name }) => ({ value: dialCode, label: `${name} (${dialCode})` }))

    for (const code of [fallbackCode.value, dialCode.value]) {
        if (!list.some(option => option.value === code)) list.push({ value: code, label: code })
    }

    return list
})

const digitsOf = (text: string) => text.replace(/\D/g, '')

// The trunk zero is replaced by the dial code, except in Italy where it is part of the number
const withoutTrunkZero = (digits: string, code: string) => (code === '+39' ? digits : digits.replace(/^0+/, ''))

// '0812...', '+62 812...' and '0062812...' all end up as dial code '+62' and number '812...'
function parse(text: string, currentCode: string) {
    let value = text.trim()
    if (value.startsWith('00')) value = `+${value.slice(2)}`

    let code = currentCode
    let digits = digitsOf(value)

    if (value.startsWith('+')) {
        // No dial code is the start of another one, so the first match is the only one
        const match = options.value.find(option => `+${digits}`.startsWith(option.value))?.value
        // E.164 numbers have at most 15 digits
        if (!match) return { code, number: `+${digits.slice(0, 15)}` }

        code = match
        digits = digits.slice(match.length - 1)
    }

    return { code, number: withoutTrunkZero(digits, code).slice(0, 15) }
}

function compose() {
    const digits = digitsOf(number.value)
    if (!digits) return ''

    return `${number.value.startsWith('+') ? '+' : dialCode.value}${digits}`
}

function read(value: string) {
    const parsed = parse(value, fallbackCode.value)
    dialCode.value = parsed.code
    number.value = parsed.number
}

read(model.value)

// Changed from outside, e.g. the form was cleared
watch(model, (value) => {
    if (value !== compose()) read(value)
})
// An empty or a local number follows the default, one with its own dial code keeps it
watch(fallbackCode, (code) => {
    if (!model.value) dialCode.value = code
    else if (!model.value.startsWith('+')) read(model.value)
})
// A saved dial code is only recognized once the list is there
watch(countries, () => {
    if (model.value) read(model.value)
})

function onInput(event: Event) {
    const el = event.target as HTMLInputElement
    const typedDigits = digitsOf(el.value)
    const digitsBeforeCaret = digitsOf(el.value.slice(0, el.selectionStart ?? el.value.length)).length

    const parsed = parse(el.value, dialCode.value)
    dialCode.value = parsed.code
    number.value = parsed.number
    el.value = parsed.number
    model.value = compose()

    // Digits are only removed from the front (zero, dial code) or the end (too long)
    const removed = Math.max(typedDigits.indexOf(digitsOf(parsed.number)), 0)
    let remaining = Math.max(digitsBeforeCaret - removed, 0)
    let pos = parsed.number.startsWith('+') ? 1 : 0
    while (pos < parsed.number.length && remaining > 0) {
        pos++
        remaining--
    }
    el.setSelectionRange(pos, pos)
}

function onDialCodeChange(event: Event) {
    dialCode.value = (event.target as HTMLSelectElement).value
    // Choosing a code replaces an unknown one that was typed
    number.value = withoutTrunkZero(digitsOf(number.value), dialCode.value)
    model.value = compose()
}
</script>

<template>
    <AppTextInput
        v-model="number"
        type="tel"
        :label="props.label"
        :placeholder="props.placeholder"
        :error-message="props.errorMessage"
        :is-required="props.isRequired"
        :disabled="props.disabled"
        :readonly="props.readonly"
        inputmode="tel"
        autocomplete="tel"
        @input="onInput"
    >
        <template #prefix>
            <!-- The native select lies invisibly over the code, so only the code is shown while the list has the country names -->
            <span class="relative -mx-3 flex items-center gap-1 self-stretch rounded-s px-3 has-focus-visible:ring-2 has-focus-visible:ring-primary">
                {{ dialCode }}
                <i class="iconify lucide--chevron-down size-4 text-default-500"></i>
                <select
                    :value="dialCode"
                    :aria-label="$t('phone.dialCode')"
                    :disabled="props.disabled || props.readonly"
                    class="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                    @change="onDialCodeChange"
                >
                    <option v-for="option in options" :key="option.value" :value="option.value" class="text-default-800">{{ option.label }}</option>
                </select>
            </span>
        </template>
    </AppTextInput>
</template>
