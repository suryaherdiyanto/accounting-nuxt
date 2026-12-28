<script setup lang="ts">
import { MAX_UPLOAD_SIZE, UPLOAD_ACCEPT, type UploadedFile } from '#shared/upload'

// Dashed dropzone. It collects and validates files, and uploads them when `autoUpload` is set.
const props = withDefaults(defineProps<{
    label?: string
    errorMessage?: string
    isRequired?: boolean
    disabled?: boolean
    // Without it a new file replaces the current one
    multiple?: boolean
    // Same format as the native attribute, e.g. "image/*,.pdf"
    accept?: string
    // Per file, in bytes
    maxSize?: number
    // Only used with `multiple`
    maxFiles?: number
    // Sends each file to the current organization's `files` API as it is added. `accept` and `maxSize` default to the API's limits
    autoUpload?: boolean
    // Upload progress (0-100) per file, the bar is hidden for files without one
    progress?: Map<File, number>
}>(), {
    multiple: false,
})

const files = defineModel<File[]>({ default: () => [] })

const emit = defineEmits<{
    // Files that failed `accept`, `maxSize` or `maxFiles`
    reject: [files: File[]]
    // Only with `autoUpload`
    uploaded: [file: File, uploaded: UploadedFile]
    // The file is taken out of the list again
    uploadError: [file: File, message: string]
}>()

const accept = computed(() => props.accept ?? (props.autoUpload ? UPLOAD_ACCEPT : undefined))
const maxSize = computed(() => props.maxSize ?? (props.autoUpload ? MAX_UPLOAD_SIZE : undefined))

const { t, locale } = useI18n()
const id = useId()
const input = ref<HTMLInputElement>()

function formatSize(bytes: number) {
    const units = ['B', 'KB', 'MB', 'GB']
    const unit = bytes > 0 ? Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1) : 0

    return `${new Intl.NumberFormat(locale.value, { maximumFractionDigits: 1 }).format(bytes / 1024 ** unit)} ${units[unit]}`
}

/* Adding and removing */
// Why the last selection was (partly) refused
const rejection = ref('')

// The native `accept` only filters the file picker, dropped files are checked here
function isAccepted(file: File) {
    if (!accept.value) return true

    const name = file.name.toLowerCase()
    const type = file.type.toLowerCase()

    return accept.value.split(',').map(rule => rule.trim().toLowerCase()).filter(Boolean).some((rule) => {
        if (rule.startsWith('.')) return name.endsWith(rule)
        if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1))
        return type === rule
    })
}

const isSame = (a: File, b: File) => a.name === b.name && a.size === b.size && a.lastModified === b.lastModified

function add(selected: FileList | null | undefined) {
    if (props.disabled || !selected?.length) return

    const next = props.multiple ? [...files.value] : []
    const limit = props.multiple ? props.maxFiles ?? Infinity : 1
    const rejected: File[] = []
    let reason = ''
    let changed = false

    for (const file of selected) {
        if (next.some(item => isSame(item, file))) continue

        let error = ''
        if (!isAccepted(file)) error = t('upload.unsupported', { name: file.name })
        else if (maxSize.value && file.size > maxSize.value) error = t('upload.tooLarge', { name: file.name, size: formatSize(maxSize.value) })
        else if (next.length >= limit) error = t('upload.tooMany', { max: limit })

        if (error) {
            rejected.push(file)
            reason ||= error
            continue
        }

        next.push(file)
        changed = true
    }

    rejection.value = reason
    // A refused file doesn't clear the current one
    if (changed) files.value = next
    if (rejected.length) emit('reject', rejected)
}

function remove(file: File) {
    rejection.value = ''
    files.value = files.value.filter(item => item !== file)
}

function onChange() {
    add(input.value?.files)
    // Otherwise picking a removed file again doesn't fire `change`
    if (input.value) input.value.value = ''
}

/* Uploading */
const { progress: uploadProgress } = useFileUpload(files, {
    enabled: () => props.autoUpload,
    onUploaded: (file, uploaded) => emit('uploaded', file, uploaded),
    onFailed: (file, message) => {
        rejection.value = t('upload.failed', { name: file.name, message })
        // So it can be picked again to retry
        files.value = files.value.filter(item => item !== file)
        emit('uploadError', file, message)
    },
})

const progressOf = (file: File) => uploadProgress.get(file) ?? props.progress?.get(file)

/* Drag and drop */
const dragging = ref(false)

function onDragLeave(event: DragEvent) {
    // Also fires when moving between the children
    if (!(event.currentTarget as Node).contains(event.relatedTarget as Node | null)) dragging.value = false
}

function onDrop(event: DragEvent) {
    dragging.value = false
    add(event.dataTransfer?.files)
}

/* Image thumbnails */
const thumbnails = shallowRef(new Map<File, string>())

function syncThumbnails(current: File[]) {
    const next = new Map<File, string>()

    for (const file of current) {
        if (!file.type.startsWith('image/')) continue
        next.set(file, thumbnails.value.get(file) ?? URL.createObjectURL(file))
    }
    for (const [file, url] of thumbnails.value) {
        if (!next.has(file)) URL.revokeObjectURL(url)
    }

    thumbnails.value = next
}

// Client only, object URLs don't exist while server rendering
onMounted(() => watch(files, syncThumbnails, { immediate: true, deep: true }))
onBeforeUnmount(() => syncThumbnails([]))

const error = computed(() => props.errorMessage || rejection.value)
</script>

<template>
    <div class="mb-3">
        <label v-if="props.label" :for="id" class="inline-block mb-2 font-medium">
            {{ props.label }} <span v-if="props.isRequired" class="text-danger">*</span>
        </label>

        <!-- The wrapper takes the drop, so dropping on a disabled zone doesn't open the file in the browser -->
        <div
            data-dropzone
            @dragover.prevent="dragging = !props.disabled"
            @dragleave="onDragLeave"
            @drop.prevent="onDrop"
        >
            <button
                :id="id"
                type="button"
                :disabled="props.disabled"
                :aria-describedby="error ? `${id}-error` : undefined"
                :class="[
                    'flex w-full flex-col items-center justify-center rounded-md border border-dashed p-6 text-center transition-colors',
                    'focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60',
                    error ? 'border-danger' : dragging ? 'border-primary bg-primary/5' : 'border-default-300 enabled:hover:border-primary',
                ]"
                @click="input?.click()"
            >
                <i class="iconify lucide--cloud-upload pointer-events-none mb-3 size-12 text-default-500"></i>
                <span class="pointer-events-none text-base text-default-500">{{ $t('upload.dropzone') }}</span>
                <span v-if="maxSize" class="pointer-events-none mt-2 text-sm text-default-400">
                    {{ $t('upload.maxSize', { size: formatSize(maxSize) }) }}
                </span>
            </button>

            <input
                ref="input"
                type="file"
                class="hidden"
                :accept="accept"
                :multiple="props.multiple"
                :disabled="props.disabled"
                @change="onChange"
            >
        </div>

        <p v-if="error" :id="`${id}-error`" class="mt-1 text-sm text-danger">{{ error }}</p>

        <ul v-if="files.length">
            <li
                v-for="file in files"
                :key="`${file.name}-${file.size}-${file.lastModified}`"
                class="mt-1 flex items-center gap-3 rounded border border-dashed border-default-200 p-2.5 dark:border-white/14"
            >
                <img v-if="thumbnails.has(file)" :src="thumbnails.get(file)" alt="" class="size-12 shrink-0 rounded bg-default-100 object-cover">
                <span v-else class="flex size-12 shrink-0 items-center justify-center rounded bg-default-100">
                    <i class="iconify lucide--file size-6 text-default-500"></i>
                </span>

                <div class="min-w-0 flex-1">
                    <div class="flex items-center justify-between gap-2">
                        <span class="truncate text-sm font-semibold text-default-800">{{ file.name }}</span>
                        <span class="shrink-0 text-xs text-default-500">{{ formatSize(file.size) }}</span>
                    </div>

                    <div
                        v-if="progressOf(file) !== undefined"
                        role="progressbar"
                        :aria-label="$t('upload.uploading', { name: file.name })"
                        aria-valuemin="0"
                        aria-valuemax="100"
                        :aria-valuenow="progressOf(file)"
                        class="mt-1.5 h-1.5 w-full overflow-hidden rounded bg-default-100"
                    >
                        <div class="h-full bg-primary transition-all duration-300 ease-in-out" :style="{ width: `${progressOf(file)}%` }"></div>
                    </div>
                </div>

                <button
                    type="button"
                    class="shrink-0 text-danger disabled:opacity-50"
                    :aria-label="$t('upload.remove', { name: file.name })"
                    :disabled="props.disabled"
                    @click="remove(file)"
                >
                    <i class="iconify lucide--x size-4"></i>
                </button>
            </li>
        </ul>
    </div>
</template>
