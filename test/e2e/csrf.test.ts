import 'dotenv/config'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { fetch, setup } from '@nuxt/test-utils/e2e'
import { csrfHeaders } from './csrf'

await setup({ rootDir: fileURLToPath(new URL('../..', import.meta.url)) })

// Every endpoint that changes data
const mutations = [
  ['POST', '/api/auth/login'],
  ['POST', '/api/auth/logout'],
  ['DELETE', '/api/_auth/session'],
  ['POST', '/api/categories'],
  ['PUT', '/api/categories/abc'],
  ['DELETE', '/api/categories/abc'],
  ['POST', '/api/coa'],
  ['PUT', '/api/coa/abc'],
  ['DELETE', '/api/coa/abc'],
  ['POST', '/api/files'],
] as const

describe('CSRF protection', () => {
  it.each(mutations)('rejects %s %s without a token', async (method, url) => {
    const res = await fetch(url, { method })

    expect(res.status).toBe(403)
  })

  it.each(mutations)('rejects %s %s with a token of another cookie', async (method, url) => {
    const [own, other] = await Promise.all([csrfHeaders(), csrfHeaders()])

    const res = await fetch(url, { method, headers: { ...own, 'csrf-token': other['csrf-token'] } })

    expect(res.status).toBe(403)
  })

  // Not 403: the request reaches the handler, which refuses it for its own reason
  it.each(mutations)('lets %s %s through with a valid token', async (method, url) => {
    const res = await fetch(url, { method, headers: await csrfHeaders() })

    expect(res.status).not.toBe(403)
  })
})
