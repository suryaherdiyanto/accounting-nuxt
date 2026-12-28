import type { UploadedFile } from '#shared/upload'

type Texts = {
    locale: string
    t: (key: string) => string
    getErrorMessage: ReturnType<typeof useErrorMessage>
}

// One request per file, so each has its own progress and can be cancelled.
// XHR because `fetch` can't report upload progress
function send(url: string, file: File, onProgress: (percent: number) => void, { locale, t, getErrorMessage }: Texts) {
    const xhr = new XMLHttpRequest()
    const response = new Promise<UploadedFile>((resolve, reject) => {
        xhr.upload.onprogress = (event) => {
            // 100 is reserved for when the server has answered
            if (event.lengthComputable) onProgress(Math.min(99, Math.round(event.loaded / event.total * 100)))
        }
        xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) resolve(xhr.response[0])
            else reject(new Error(getErrorMessage({ statusCode: xhr.status, data: xhr.response }, t('upload.serverError'))))
        }
        xhr.onerror = () => reject(new Error(t('upload.connectionFailed')))
        xhr.onabort = () => reject(new Error(t('upload.cancelled')))

        xhr.open('POST', url)
        xhr.responseType = 'json'
        xhr.setRequestHeader('Accept', 'application/json')
        // XHR isn't covered by `$fetch` and `$csrfFetch`
        xhr.setRequestHeader('x-locale', locale)
        const { csrf, headerName } = useCsrf()
        if (csrf) xhr.setRequestHeader(headerName, csrf)
        // No Content-Type, the browser adds it with the boundary
        const form = new FormData()
        form.append('file', file)
        xhr.send(form)
    })

    return { response, abort: () => xhr.abort() }
}

// Keeps the server in step with a list of files: uploads the new ones, cancels the removed ones
export function useFileUpload(files: Ref<File[]>, options: {
    enabled: () => boolean
    onUploaded: (file: File, uploaded: UploadedFile) => void
    onFailed: (file: File, message: string) => void
}) {
    const { organization } = useOrganization()
    const { t, locale } = useI18n()
    const getErrorMessage = useErrorMessage()
    const progress = shallowReactive(new Map<File, number>())
    // Also holds finished uploads, so a file is never sent twice
    const uploads = new Map<File, () => void>()

    function forget(file: File) {
        const abort = uploads.get(file)
        uploads.delete(file)
        progress.delete(file)
        abort?.()
    }

    function start(file: File) {
        const request = send(`/api/organizations/${organization.value?.id}/files`, file, (percent) => {
            if (uploads.get(file) === request.abort) progress.set(file, percent)
        }, { locale: locale.value, t, getErrorMessage })
        uploads.set(file, request.abort)
        progress.set(file, 0)

        // A removed file's request is no longer the current one, its outcome is ignored
        request.response.then((uploaded) => {
            if (uploads.get(file) !== request.abort) return
            progress.set(file, 100)
            options.onUploaded(file, uploaded)
        }, (error: Error) => {
            if (uploads.get(file) !== request.abort) return
            forget(file)
            options.onFailed(file, error.message)
        })
    }

    function sync(current: File[]) {
        for (const file of uploads.keys()) {
            if (!current.includes(file)) forget(file)
        }
        for (const file of current) {
            if (!uploads.has(file)) start(file)
        }
    }

    onMounted(() => {
        if (options.enabled()) watch(files, sync, { immediate: true, deep: true })
    })
    onBeforeUnmount(() => sync([]))

    return { progress }
}
