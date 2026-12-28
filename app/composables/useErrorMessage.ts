// The message of a failed request, to show to the user
export function useErrorMessage() {
    const { t } = useI18n()

    return (error: any, fallback = t('errors.general')): string => {
        // The only 403 is a rejected CSRF token, reloading the page gets a new one
        if (error?.statusCode === 403) return t('errors.pageExpired')

        return error?.data?.message || fallback
    }
}
