export function useLogout() {
    const { fetch: refreshSession } = useUserSession()
    const { organization } = useOrganization()
    const { $csrfFetch } = useNuxtApp()

    return async () => {
        await $csrfFetch('/api/auth/logout', { method: 'POST' })
        // Not `clear()`, its DELETE request is sent without the CSRF token
        await refreshSession()
        await navigateTo('/login')
        // The next user has to pass the access check again
        organization.value = null
    }
}
