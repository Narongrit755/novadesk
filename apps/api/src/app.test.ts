import request from 'supertest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp } from './app.js'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('GET /health', () => {
  it('returns 200 ok', async () => {
    const app = createApp({ checkDb: async () => ({ latencyMs: 0 }) })

    const res = await request(app).get('/health')

    expect(res.status).toBe(200)
    expect(res.body).toEqual({ status: 'ok' })
  })
})

describe('GET /health/db', () => {
  it('returns 200 with latency when the database is reachable', async () => {
    const app = createApp({ checkDb: async () => ({ latencyMs: 3 }) })

    const res = await request(app).get('/health/db')

    expect(res.status).toBe(200)
    expect(res.body).toEqual({ status: 'ok', db: 'up', latencyMs: 3 })
  })

  it('returns 503 without leaking error details when the database is down', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const app = createApp({
      checkDb: async () => {
        throw new Error('password authentication failed for user "novadesk"')
      },
    })

    const res = await request(app).get('/health/db')

    expect(res.status).toBe(503)
    expect(res.body).toEqual({ status: 'error', db: 'down' })
    expect(res.text).not.toContain('password')
    expect(consoleError).toHaveBeenCalled()
  })
})
