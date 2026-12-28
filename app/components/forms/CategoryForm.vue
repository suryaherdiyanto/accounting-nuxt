<script setup lang="ts">
import { SLUG_MAX_LENGTH, slugify } from '#shared/slug'

export type CategoryFormData = {
    name: string
    slug: string
    description: string
}

defineProps<{
    id: string
    // field name -> message, as returned by the API
    errors?: Record<string, string>
}>()

defineEmits<{
    submit: []
}>()

const model = defineModel<CategoryFormData>({ required: true })

// Already checked when editing a category whose slug doesn't follow its name
const customSlug = ref(model.value.slug !== '' && model.value.slug !== slugify(model.value.name))

// Unchecking goes back to the slug of the name
watch([() => model.value.name, customSlug], ([name, custom]) => {
    if (!custom) model.value.slug = slugify(name)
})

// On change, not on input, otherwise a "-" couldn't be typed
function normalizeSlug() {
    model.value.slug = slugify(model.value.slug)
}
</script>

<template>
    <form :id="id" novalidate @submit.prevent="$emit('submit')">
        <AppTextInput v-model="model.name" :label="$t('category.name')" :placeholder="$t('category.namePlaceholder')" maxlength="50" is-required :error-message="errors?.name" />
        <AppTextInput
            v-model="model.slug"
            :label="$t('category.slug')"
            :placeholder="$t('category.slugPlaceholder')"
            :maxlength="SLUG_MAX_LENGTH"
            :readonly="!customSlug"
            :class="{ 'bg-default-100 text-default-500': !customSlug }"
            :error-message="errors?.slug"
            @change="normalizeSlug"
        />
        <AppCheckbox v-model="customSlug" :label="$t('category.customSlug')" />
        <AppTextarea v-model="model.description" :label="$t('common.description')" :placeholder="$t('category.descriptionPlaceholder')" maxlength="255" :error-message="errors?.description" />
    </form>
</template>
