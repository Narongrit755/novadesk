import { eq } from 'drizzle-orm'
import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

import { createApp } from '../src/app.js'
import { db, pool } from '../src/db/client.js'
import { requestEvents, serviceRequests } from '../src/db/schema.js'
import { agent, requester, resetDb, validRequest } from './helpers.js'

// ADR-0001: two status changes at the same time must succeed once, the other gets 409, and only one
// event is written. Two requests fired together usually run one after the other and never race, so
// the test holds the row lock until both are waiting on it, then releases it.
const app = createApp({ checkDb: async () => ({ latencyMs: 0 }) })

let staffId: string

beforeEach(async () => {
  ;({ staffId } = await resetDb())
})

afterAll(async () => {
  await pool.end()
})

async function createRequest() {
  const res = await request(app).post('/api/v1/requests').set(requester).send(validRequest)
  expect(res.status).toBe(201)
  return res.body.id as string
}

const assign = (id: string) =>
  request(app).patch(`/api/v1/requests/${id}/assign`).set(agent).send({ assigneeId: staffId })

const changeStatus = (id: string, status: string) =>
  request(app).patch(`/api/v1/requests/${id}/status`).set(agent).send({ status })

const countEvents = (id: string) => db.$count(requestEvents, eq(requestEvents.requestId, id))

// The pool has a 2 second query timeout, so the lock must be released well before that.
async function waitForLockWaiters(count: number) {
  const deadline = Date.now() + 1500
  while (Date.now() < deadline) {
    const { rows } = await pool.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'`,
    )
    if (rows[0].n >= count) return
    await new Promise((resolve) => setTimeout(resolve, 20))
  }
  throw new Error(`expected ${count} sessions waiting for the row lock`)
}

// Sends both requests while another transaction holds the row lock, and releases it once both wait.
async function race(id: string, send: () => request.Test) {
  const holder = await pool.connect()
  try {
    await holder.query('BEGIN')
    await holder.query('SELECT id FROM service_requests WHERE id = $1 FOR UPDATE', [id])
    const pending = Promise.all([send(), send()])
    try {
      await waitForLockWaiters(2)
    } finally {
      await holder.query('ROLLBACK')
    }
    return await pending
  } finally {
    holder.release()
  }
}

function expectOneWinner(responses: request.Response[]) {
  expect(responses.map((r) => r.status).sort()).toEqual([200, 409])
  const loser = responses.find((r) => r.status === 409)!
  expect(loser.headers['content-type']).toMatch(/application\/problem\+json/)
  expect(loser.body.detail).toBe('สถานะของคำขอถูกเปลี่ยนไปแล้ว กรุณาโหลดข้อมูลใหม่')
}

describe('Concurrent status changes (ADR-0001)', () => {
  it('PATCH /status: in_progress -> resolved twice at once succeeds once and writes one event', async () => {
    const id = await createRequest()
    expect((await assign(id)).status).toBe(200)
    expect((await changeStatus(id, 'in_progress')).status).toBe(200)
    const eventsBefore = await countEvents(id)

    const responses = await race(id, () => changeStatus(id, 'resolved'))

    expectOneWinner(responses)
    const [row] = await db.select().from(serviceRequests).where(eq(serviceRequests.id, id))
    expect(row.status).toBe('resolved')
    expect(await countEvents(id)).toBe(eventsBefore + 1)
  })

  it('PATCH /assign: new -> assigned twice at once succeeds once and writes one event', async () => {
    const id = await createRequest()
    const eventsBefore = await countEvents(id)

    const responses = await race(id, () => assign(id))

    expectOneWinner(responses)
    const [row] = await db.select().from(serviceRequests).where(eq(serviceRequests.id, id))
    expect(row).toMatchObject({ status: 'assigned', assigneeId: staffId })
    expect(await countEvents(id)).toBe(eventsBefore + 1)
  })
})
