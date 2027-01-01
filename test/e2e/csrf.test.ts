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
  ['POST', '/api/organizations'],
  ['PUT', '/api/organizations/abc'],
  ['DELETE', '/api/organizations/abc'],
  ['POST', '/api/organizations/abc/vendors'],
  ['PUT', '/api/organizations/abc/vendors/abc'],
  ['DELETE', '/api/organizations/abc/vendors/abc'],
  ['POST', '/api/organizations/abc/categories'],
  ['PUT', '/api/organizations/abc/categories/abc'],
  ['DELETE', '/api/organizations/abc/categories/abc'],
  ['POST', '/api/organizations/abc/coa'],
  ['PUT', '/api/organizations/abc/coa/abc'],
  ['DELETE', '/api/organizations/abc/coa/abc'],
  ['POST', '/api/organizations/abc/files'],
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
