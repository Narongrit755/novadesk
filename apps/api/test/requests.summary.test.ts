import request from 'supertest'
import { afterAll, describe, expect, it } from 'vitest'

import { createApp } from '../src/app.js'
import { STATUSES } from '../src/domain/status.js'

// GET /api/v1/requests/summary (operationId: getRequestSummary)
const app = createApp({ checkDb: async () => ({ latencyMs: 0 }) })

const requester = { 'x-user-email': 'somchai@example.com', 'x-user-role': 'requester' }
const agent = { 'x-user-email': 'wichai@example.com', 'x-user-role': 'agent' }

describe('GET /api/v1/requests/summary - 401 Unauthorized (Mock Auth)', () => {
  it('rejects requests without identity headers', async () => {
    const res = await request(app).get('/api/v1/requests/summary')
    expect(res.status).toBe(401)
    expect(res.headers['content-type']).toMatch(/application\/problem\+json/)
    expect(res.body).toMatchObject({ type: 'about:blank', status: 401 })
  })

  it('rejects an unknown role', async () => {
    const res = await request(app)
      .get('/api/v1/requests/summary')
      .set({ ...requester, 'x-user-role': 'admin' })
    expect(res.status).toBe(401)
    expect(res.headers['content-type']).toMatch(/application\/problem\+json/)
  })
})

// Needs a running PostgreSQL (`npm run db:up`). Read-only: compares against the list endpoint, writes nothing.
describe.skipIf(!process.env.DATABASE_URL)('GET /api/v1/requests/summary - 200 against real PostgreSQL', () => {
  afterAll(async () => {
    const { pool } = await import('../src/db/client.js')
    await pool.end()
  })

  for (const [role, headers] of [
    ['requester', requester],
    ['agent', agent],
  ] as const) {
    it(`returns a count for every status (${role})`, async () => {
      const res = await request(app).get('/api/v1/requests/summary').set(headers)

      expect(res.status).toBe(200)
      expect(res.headers['content-type']).toMatch(/application\/json/)
      // Every status is present, including ones with no requests (0).
      expect(Object.keys(res.body.data).sort()).toEqual([...STATUSES].sort())
      for (const value of Object.values(res.body.data)) {
        expect(Number.isInteger(value)).toBe(true)
        expect(value).toBeGreaterThanOrEqual(0)
      }
    })
  }

  it('matches meta.total of the list endpoint for each status', async () => {
    const res = await request(app).get('/api/v1/requests/summary').set(agent)
    expect(res.status).toBe(200)

    for (const status of STATUSES) {
      const list = await request(app).get('/api/v1/requests').query({ status, pageSize: 1 }).set(agent)
      expect(list.status).toBe(200)
      expect(res.body.data[status], `count for ${status}`).toBe(list.body.meta.total)
    }
  })
})
