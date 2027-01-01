import type { CurrentOrganization } from "~/composables/useOrganization"
import type { Organization } from "~~/server/database/schema"

const within = (path: string, base: string) => path === base || path.startsWith(`${base}/`)

export default defineNuxtRouteMiddleware(async (to) => {
  const { loggedIn } = useUserSession()
  const { organization } = useOrganization()
  // Sends the cookies along when server rendering
  const request = useRequestFetch()
  const inApp = within(to.path, '/app')

  if (!loggedIn.value) {
    return inApp || within(to.path, '/organizations') ? navigateTo('/login') : undefined
  }

  // Where a user starts, depends on how many organizations they have
  const home = async () => {
    const { owned, joined } = await request('/api/organizations')
    const all = [...owned, ...joined]

    if (!all.length) return '/organizations/create'
    return all.length === 1 ? `/app/${all[0]!.id}/dashboard` : '/organizations'
  }

  try {
    if (to.path === '/login') return navigateTo(await home())
    if (!inApp) return

    const { id } = to.params as { id?: string }
    if (!id) {
      // `/app`, and the URLs from before organizations e.g. `/app/coa`. Anything deeper is a 404
      return to.path.split('/').filter(Boolean).length <= 2 ? navigateTo(await home()) : undefined
    }
    if (organization.value?.id === id) return

    try {
      const { name, logo, dialCode, currency } = await request<Organization & Pick<CurrentOrganization, 'dialCode' | 'currency'>>(`/api/organizations/${encodeURIComponent(id)}`)
      organization.value = { id, name, logo, dialCode, currency }
    } catch (error: any) {
      // Doesn't exist or no access
      if (error?.statusCode !== 404) throw error
      return navigateTo(await home())
    }
  } catch (error: any) {
    if (error?.statusCode !== 401) throw error
    // The session is no longer valid. Stays on the login page, otherwise it redirects forever
    if (to.path !== '/login') return navigateTo('/login')
  }
})
