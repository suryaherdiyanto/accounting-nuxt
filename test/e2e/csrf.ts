import { fetch } from '@nuxt/test-utils/e2e'

const toCookie = (res: Response) => res.headers.getSetCookie().map(c => c.split(';')[0]).join('; ')

// What a browser has after opening a page: the secret cookie and the token in the meta tag.
// Pass the session cookie to make requests as a logged in user
export const csrfHeaders = async (session = '') => {
  const res = await fetch('/login', { headers: { cookie: session } })
  const token = (await res.text()).match(/<meta name="csrf-token" content="([^"]+)">/)?.[1]
  if (!token) throw new Error('No CSRF token on the page')

  return { cookie: [session, toCookie(res)].filter(Boolean).join('; '), 'csrf-token': token }
}
