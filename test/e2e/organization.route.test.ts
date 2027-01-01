import 'dotenv/config'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Pool } from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { fetch, setup } from '@nuxt/test-utils/e2e'
import { dropTablesAndTypes } from '../../server/utils/migration'
import { csrfHeaders } from './csrf'

// The server reads PG_*; point it at the test database before it is built/started.
for (const key of ['HOST', 'PORT', 'USER', 'PASSWORD', 'DB']) process.env[`PG_${key}`] = process.env[`PG_TEST_${key}`]
const uploadPath = process.env.UPLOAD_PATH = await mkdtemp(join(tmpdir(), 'uploads-'))

const pool = new Pool({
  host: process.env.PG_TEST_HOST,
  port: Number(process.env.PG_TEST_PORT),
  user: process.env.PG_TEST_USER,
  password: process.env.PG_TEST_PASSWORD,
  database: process.env.PG_TEST_DB,
})

await setup({ rootDir: fileURLToPath(new URL('../..', import.meta.url)) })

type Headers = Record<string, string>

const login = async (email: string): Promise<Headers> => {
  const csrf = await csrfHeaders()
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { ...csrf, 'content-type': 'application/json' },
    body: JSON.stringify({ email }),
  })
  const session = res.headers.getSetCookie().map(c => c.split(';')[0]).find(c => c!.startsWith('nuxt-session='))!

  return { ...csrf, cookie: `${csrf.cookie}; ${session}` }
}
const send = (headers: Headers, method: string, url: string, body?: unknown) => fetch(url, {
  method,
  headers: { ...headers, ...(body ? { 'content-type': 'application/json' } : {}) },
  body: body ? JSON.stringify(body) : undefined,
})
const redirectOf = async (headers: Headers, url: string) => {
  const res = await fetch(url, { headers, redirect: 'manual' })
  return res.status === 302 ? res.headers.get('location') : res.status
}
const createOrganization = async (headers: Headers, name: string): Promise<string> => {
  const options = await (await send(headers, 'GET', '/api/organizations/options')).json()
  const res = await send(headers, 'POST', '/api/organizations', {
    name,
    sectorId: options.sectors[0].value,
    countryId: options.countries[0].value,
    currencyId: options.currencies[0].value,
    timezoneId: options.timezones[0].value,
    fiscalDate: '31',
    fiscalMonth: '12',
  })
  expect(res.status).toBe(201)
  return (await res.json()).id
}

let owner: Headers, member: Headers, outsider: Headers
// Both of the owner, the member only joined the first
let first: string, second: string

describe('organization routes', () => {
  beforeAll(async () => {
    await migrate(drizzle({ client: pool }), { migrationsFolder: './server/database/migrations', migrationsTable: '__drizzle_migrations' })
    await pool.query(`insert into users (email) values ('owner@example.com'), ('member@example.com'), ('outsider@example.com')`)
    await pool.query(`insert into business_sectors (name) values ('Retail')`)
    await pool.query(`insert into countries (name, code_iso, dial_code) values ('Indonesia', 'ID', '+62')`)
    await pool.query(`insert into currencies (name, code_iso, symbol) values ('Rupiah', 'IDR', 'Rp')`)
    await pool.query(`insert into timezones (name, utc_offset) values ('Asia/Jakarta', 7)`)
    owner = await login('owner@example.com')
    member = await login('member@example.com')
    outsider = await login('outsider@example.com')
  })

  afterAll(async () => {
    await dropTablesAndTypes(pool)
    await pool.end()
    await rm(uploadPath, { recursive: true, force: true })
  })

  it('sends guests to the login page', async () => {
    for (const url of ['/app', '/app/abc/dashboard', '/organizations', '/organizations/create']) {
      expect(await redirectOf({}, url)).toBe('/login')
    }
    expect((await fetch('/api/organizations')).status).toBe(401)
  })

  it('requires an organization first', async () => {
    for (const url of ['/login', '/app', '/app/dashboard', '/app/abc/dashboard']) {
      expect(await redirectOf(owner, url)).toBe('/organizations/create')
    }
    expect(await redirectOf(owner, '/organizations/create')).toBe(200)
  })

  it('rejects invalid data, including ids that are not obfuscated', async () => {
    const res = await send(owner, 'POST', '/api/organizations', { name: '', sectorId: 1 })

    expect(res.status).toBe(422)
    expect(Object.keys((await res.json()).data.errors)).toEqual(expect.arrayContaining(['name', 'sectorId']))
  })

  it('translates the errors of the fields', async () => {
    const body = { name: 'x'.repeat(101), sectorId: 1 }
    const errors = async (headers: Headers) => (await (await send(headers, 'POST', '/api/organizations', body)).json()).data.errors

    expect(await errors(owner)).toMatchObject({ name: 'Nama organisasi maksimal 100 karakter', sectorId: 'Sektor bisnis wajib dipilih' })
    expect(await errors({ ...owner, 'x-locale': 'en' })).toMatchObject({ name: 'Organization name can be at most 100 characters', sectorId: 'Select a business sector' })
  })

  it('opens the dashboard of the only organization', async () => {
    first = await createOrganization(owner, 'Toko Satu')

    for (const url of ['/login', '/app', '/app/coa', '/app/abc/dashboard', `/app/${first}`]) {
      expect(await redirectOf(owner, url)).toBe(`/app/${first}/dashboard`)
    }
    const page = await fetch(`/app/${first}/dashboard`, { headers: owner })
    const html = await page.text()
    expect(page.status).toBe(200)
    expect(html).toContain('Toko Satu')
    // rendered in the dashboard layout, with links within the organization
    expect(html).toContain(`href="/app/${first}/coa"`)
    expect(await redirectOf(owner, `/app/${first}/tidak-ada`)).toBe(404)
  })

  it('lets the user choose between several organizations', async () => {
    second = await createOrganization(owner, 'Toko Dua')

    expect(await redirectOf(owner, '/app')).toBe('/organizations')
    const html = await (await fetch('/organizations', { headers: owner })).text()
    expect(html).toContain('Toko Satu')
    expect(html).toContain('Toko Dua')
  })

  it('opens an organization for its members, not for others', async () => {
    await pool.query(`insert into users_organizations select u.id, o.id from users u, organizations o where u.email = 'member@example.com' and o.name = 'Toko Satu'`)

    expect(await redirectOf(member, '/app')).toBe(`/app/${first}/dashboard`)
    expect(await redirectOf(member, `/app/${second}/dashboard`)).toBe(`/app/${first}/dashboard`)
    expect(await redirectOf(outsider, `/app/${first}/dashboard`)).toBe('/organizations/create')

    const { owned, joined } = await (await send(member, 'GET', '/api/organizations')).json()
    expect(owned).toEqual([])
    // every id is obfuscated, the internal ones are numbers
    expect(joined).toEqual([{ id: first, name: 'Toko Satu', description: null, email: null, phone: null, userId: expect.any(String) }])
  })

  it.each([
    ['coa', { code: '1000', name: 'Kas', accountType: 'Assets' }],
    ['categories', { name: 'Jasa' }],
  ])('keeps %s within the organization', async (resource, body) => {
    const url = `/api/organizations/${first}/${resource}`
    const total = async (headers: Headers, id: string) => (await (await send(headers, 'GET', `/api/organizations/${id}/${resource}`)).json()).total

    const created = await send(owner, 'POST', url, body)
    expect(created.status).toBe(201)
    const record = await created.json()
    expect(record).not.toHaveProperty('organizationId')
    expect(record).not.toHaveProperty('organizationId')

    // The same user, another organization
    expect(await total(owner, first)).toBe(1)
    expect(await total(owner, second)).toBe(0)
    expect((await send(owner, 'GET', `/api/organizations/${second}/${resource}/${record.id}`)).status).toBe(404)

    expect(await total(member, first)).toBe(1)
    expect((await send(member, 'PUT', `${url}/${record.id}`, body)).status).toBe(200)

    expect((await send(outsider, 'GET', url)).status).toBe(404)
    expect((await send(outsider, 'POST', url, body)).status).toBe(404)
    expect((await send(outsider, 'GET', `${url}/${record.id}`)).status).toBe(404)
    expect((await send(outsider, 'PUT', `${url}/${record.id}`, body)).status).toBe(404)
    expect((await send(outsider, 'DELETE', `${url}/${record.id}`)).status).toBe(404)
    expect(await total(owner, first)).toBe(1)
  })

  it('accepts uploads from members only', async () => {
    const upload = (headers: Headers) => {
      const form = new FormData()
      form.append('file', new Blob(['halo']), 'a.txt')
      return fetch(`/api/organizations/${first}/files`, { method: 'POST', headers, body: form })
    }

    expect((await upload(outsider)).status).toBe(404)
    expect((await upload(member)).status).toBe(201)
  })

  it('lets only the owner edit and delete an organization', async () => {
    const url = `/api/organizations/${first}`
    const { id, userId, country, currency, ...detail } = await (await send(owner, 'GET', url)).json()
    expect(country).toMatchObject({ dialCode: '+62' })
    expect(currency).toMatchObject({ code: 'IDR', symbol: 'Rp' })
    expect(detail).toMatchObject({ fiscalDate: 31, fiscalMonth: 12 })
    // The detail is what the edit form sends back
    const body = { ...detail, name: 'Toko Baru' }

    for (const headers of [member, outsider]) {
      expect((await send(headers, 'PUT', url, body)).status).toBe(404)
      expect((await send(headers, 'DELETE', url)).status).toBe(404)
      expect(await redirectOf(headers, `/organizations/${first}/edit`)).toBe(404)
    }
    // The form is filled with the saved values
    const page = await fetch(`/organizations/${first}/edit`, { headers: owner })
    expect(page.status).toBe(200)
    const html = await page.text()
    for (const value of [detail.sectorId, detail.timezoneId, detail.fiscalMonth]) {
      expect(html).toMatch(new RegExp(`<option[^>]*value="${value}"[^>]* selected`))
    }

    const updated = await send(owner, 'PUT', url, body)
    expect(updated.status).toBe(200)
    expect(await updated.json()).toMatchObject({ id, name: 'Toko Baru' })

    expect((await send(owner, 'DELETE', url)).status).toBe(200)
    // Gone for everyone, along with its data
    expect((await send(owner, 'GET', `${url}/coa`)).status).toBe(404)
    expect(await redirectOf(member, `/app/${first}/dashboard`)).toBe('/organizations/create')
    expect(await redirectOf(owner, '/app')).toBe(`/app/${second}/dashboard`)
  })
})
