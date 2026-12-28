import 'dotenv/config'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Pool } from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { fetch, setup } from '@nuxt/test-utils/e2e'
import { dropTablesAndTypes } from '../../server/utils/migration'
import { csrfHeaders } from './csrf'

// The server reads PG_*; point it at the test database before it is built/started.
process.env.PG_HOST = process.env.PG_TEST_HOST
process.env.PG_PORT = process.env.PG_TEST_PORT
process.env.PG_USER = process.env.PG_TEST_USER
process.env.PG_PASSWORD = process.env.PG_TEST_PASSWORD
process.env.PG_DB = process.env.PG_TEST_DB

const email = 'e2e-login@example.com'
const pool = new Pool({
  host: process.env.PG_TEST_HOST,
  port: Number(process.env.PG_TEST_PORT),
  user: process.env.PG_TEST_USER,
  password: process.env.PG_TEST_PASSWORD,
  database: process.env.PG_TEST_DB,
})

await setup({ rootDir: fileURLToPath(new URL('../..', import.meta.url)) })

const login = async (body: unknown, headers: Record<string, string> = {}) => {
  const csrf = await csrfHeaders()

  return fetch('/api/auth/login', {
    method: 'POST',
    headers: { ...csrf, 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
}

describe('login', () => {
  beforeAll(async () => {
    await migrate(drizzle({ client: pool }), { migrationsFolder: './server/database/migrations', migrationsTable: '__drizzle_migrations' })
    await pool.query('insert into users (email) values ($1) on conflict (email) do nothing', [email])
  })

  afterAll(async () => {
    await dropTablesAndTypes(pool)
    await pool.end()
  })

  it('logs in a registered email and creates a session', async () => {
    const res = await login({ email: email.toUpperCase() })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })

    const cookie = res.headers.getSetCookie().map(c => c.split(';')[0]).join('; ')
    expect(cookie).toContain('nuxt-session=')

    const session = await fetch('/api/_auth/session', { headers: { cookie } })
    const { user } = await session.json()
    expect(user.email).toBe(email)
    // only the obfuscated id and the email reach the client
    expect(Object.keys(user).sort()).toEqual(['email', 'id'])
    expect(user.id).toMatch(/^[A-Za-z0-9]{10,}$/)
  })

  it('rejects an unregistered email', async () => {
    const res = await login({ email: 'unknown@example.com' })
    expect(res.status).toBe(401)
    expect((await res.json()).message).toBe('Email tidak terdaftar')
  })

  it('rejects an invalid email', async () => {
    const res = await login({ email: 'bukan-email' })
    expect(res.status).toBe(422)
    expect((await res.json()).message).toBe('Format email tidak valid')
  })

  it('rejects a missing email', async () => {
    const res = await login({})
    expect(res.status).toBe(422)
  })

  it('answers in the language of the request, or else in Indonesian', async () => {
    const message = async (locale: string) => (await (await login({ email: 'unknown@example.com' }, { 'x-locale': locale })).json()).message

    expect(await message('en')).toBe('This email is not registered')
    expect(await message('id')).toBe('Email tidak terdaftar')
    expect(await message('xx')).toBe('Email tidak terdaftar')
    expect(await message('constructor')).toBe('Email tidak terdaftar')
  })
})
