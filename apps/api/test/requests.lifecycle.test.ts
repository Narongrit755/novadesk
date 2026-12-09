import { randomUUID } from 'node:crypto'

import { eq } from 'drizzle-orm'
import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

import { createApp } from '../src/app.js'
import { db, pool } from '../src/db/client.js'
import { requestEvents, serviceRequests, staff } from '../src/db/schema.js'
import type { RequestStatus } from '../src/domain/status.js'
import { agent, requester, resetDb, validRequest } from './helpers.js'

// Service request lifecycle against the real test database (docs/api/openapi.yaml, AC-01 to AC-13).
// Nothing is mocked: every request goes through Express, Zod, domain/status.ts and PostgreSQL.
const app = createApp({ checkDb: async () => ({ latencyMs: 0 }) })

let ids: Awaited<ReturnType<typeof resetDb>>

beforeEach(async () => {
  ids = await resetDb()
})

afterAll(async () => {
  await pool.end()
})

// ---- Helpers ----

async function createRequest(body: object = validRequest) {
  const res = await request(app).post('/api/v1/requests').set(requester).send(body)
  expect(res.status).toBe(201)
  return res.body.id as string
}

const assign = (id: string, assigneeId: string) =>
  request(app).patch(`/api/v1/requests/${id}/assign`).set(agent).send({ assigneeId })

const changeStatus = (id: string, status: RequestStatus) =>
  request(app).patch(`/api/v1/requests/${id}/status`).set(agent).send({ status })

// The happy path in order. A request is moved along it through the API, the same way a user would.
const HAPPY_PATH = ['new', 'assigned', 'in_progress', 'resolved'] as const
type PathStatus = (typeof HAPPY_PATH)[number]

async function createAt(status: PathStatus) {
  const id = await createRequest()
  for (const next of HAPPY_PATH.slice(1, HAPPY_PATH.indexOf(status) + 1)) {
    const res = next === 'assigned' ? await assign(id, ids.staffId) : await changeStatus(id, next)
    expect(res.status, `setup step -> ${next}`).toBe(200)
  }
  return id
}

// Reads straight from the database, not through the API, to prove a rejected call wrote nothing.
async function readRow(id: string) {
  const [row] = await db.select().from(serviceRequests).where(eq(serviceRequests.id, id))
  return row
}

const countEvents = (id: string) => db.$count(requestEvents, eq(requestEvents.requestId, id))

function expectProblem(res: request.Response, status: number) {
  expect(res.status).toBe(status)
  expect(res.headers['content-type']).toMatch(/application\/problem\+json/)
  expect(res.body).toMatchObject({ type: 'about:blank', status })
}

// ---- Tests ----

describe('POST /api/v1/requests', () => {
  it('returns 201 with a Location header for the new request, status new and default priority medium (AC-01)', async () => {
    const { title, description, category, requesterName } = validRequest
    const res = await request(app)
      .post('/api/v1/requests')
      .set(requester)
      .send({ title, description, category, requesterName })

    expect(res.status).toBe(201)
    expect(res.headers.location).toBe(`/api/v1/requests/${res.body.id}`)
    expect(res.body).toMatchObject({
      title,
      description,
      category,
      requesterName,
      status: 'new',
      priority: 'medium',
      requesterId: ids.requesterId,
      assigneeId: null,
    })

    // The Location URL serves the same request.
    const fetched = await request(app).get(res.headers.location).set(requester)
    expect(fetched.status).toBe(200)
    expect(fetched.body).toEqual(res.body)
  })
})

describe('Lifecycle new -> assigned -> in_progress -> resolved', () => {
  it('returns 200 at every step and records 4 timeline events in order (AC-04, AC-08, AC-12, AC-13)', async () => {
    const id = await createRequest()

    const assigned = await assign(id, ids.staffId)
    expect(assigned.status).toBe(200)
    expect(assigned.body).toMatchObject({ id, status: 'assigned', assigneeId: ids.staffId })

    const inProgress = await changeStatus(id, 'in_progress')
    expect(inProgress.status).toBe(200)
    expect(inProgress.body).toMatchObject({ id, status: 'in_progress', assigneeId: ids.staffId })

    const resolved = await changeStatus(id, 'resolved')
    expect(resolved.status).toBe(200)
    expect(resolved.body).toMatchObject({ id, status: 'resolved', assigneeId: ids.staffId })

    // AC-13: the requester sees the current status and the full timeline.
    const detail = await request(app).get(`/api/v1/requests/${id}`).set(requester)
    expect(detail.status).toBe(200)
    expect(detail.body).toMatchObject({ status: 'resolved', assigneeId: ids.staffId })

    const timeline = await request(app).get(`/api/v1/requests/${id}/events`).set(requester)
    expect(timeline.status).toBe(200)
    expect(timeline.body.meta).toEqual({ total: 4 })

    const events: {
      requestId: string
      actorId: string
      fromStatus: string | null
      toStatus: string
      createdAt: string
    }[] = timeline.body.data
    expect(events.map((e) => [e.fromStatus, e.toStatus])).toEqual([
      [null, 'new'],
      ['new', 'assigned'],
      ['assigned', 'in_progress'],
      ['in_progress', 'resolved'],
    ])
    expect(events.map((e) => e.actorId)).toEqual([ids.requesterId, ids.staffId, ids.staffId, ids.staffId])
    expect(events.every((e) => e.requestId === id)).toBe(true)

    // Oldest first (ADR-0001).
    const times = events.map((e) => Date.parse(e.createdAt))
    expect(times).toEqual([...times].sort((a, b) => a - b))
  })
})

describe('409 when skipping a status (AC-09)', () => {
  const skips: [PathStatus, RequestStatus][] = [
    ['new', 'resolved'],
    ['new', 'in_progress'],
    ['assigned', 'resolved'],
    ['in_progress', 'closed'],
    // Not in the State Machine table of the spec: closing straight from assigned (Open Question 19).
    ['assigned', 'closed'],
  ]

  it.each(skips)('rejects %s -> %s and leaves the database unchanged', async (from, to) => {
    const id = await createAt(from)
    const rowBefore = await readRow(id)
    const eventsBefore = await countEvents(id)

    const res = await changeStatus(id, to)

    expectProblem(res, 409)
    expect(res.body.detail).toBe(`ไม่สามารถเปลี่ยนสถานะจาก ${from} เป็น ${to} ได้`)

    const rowAfter = await readRow(id)
    expect(rowAfter.status).toBe(from)
    expect(rowAfter).toEqual(rowBefore)
    expect(await countEvents(id)).toBe(eventsBefore)
  })
})

describe('409 when assigning a request that is in progress (AC-06)', () => {
  it('keeps the assignee, status and timeline unchanged', async () => {
    const [otherAgent] = await db
      .insert(staff)
      .values({ name: 'วิชัย รักงาน', email: 'wichai@novadesk.local', role: 'agent' })
      .returning()
    const id = await createAt('in_progress')
    const rowBefore = await readRow(id)
    const eventsBefore = await countEvents(id)

    const res = await assign(id, otherAgent.id)

    expectProblem(res, 409)

    const rowAfter = await readRow(id)
    expect(rowAfter.status).toBe('in_progress')
    expect(rowAfter.assigneeId).toBe(ids.staffId)
    expect(rowAfter).toEqual(rowBefore)
    expect(await countEvents(id)).toBe(eventsBefore)
  })
})

describe('400 when assigning to staff that does not exist', () => {
  it('returns a field error for assigneeId and writes nothing', async () => {
    const id = await createRequest()

    const res = await assign(id, randomUUID())

    expectProblem(res, 400)
    // Only assigneeId is reported, with one message.
    expect(res.body.errors).toEqual({ assigneeId: [expect.any(String)] })

    const row = await readRow(id)
    expect(row.status).toBe('new')
    expect(row.assigneeId).toBeNull()
    expect(await countEvents(id)).toBe(1)
  })
})

describe('403 when the role header does not match the staff role', () => {
  // somchai is a requester in the staff table but claims to be an agent in the header.
  const fakeAgent = { ...requester, 'x-user-role': 'agent' }
  const cases = [
    {
      name: 'PATCH /requests/{id}/assign',
      send: (id: string) =>
        request(app).patch(`/api/v1/requests/${id}/assign`).set(fakeAgent).send({ assigneeId: ids.staffId }),
    },
    {
      name: 'PATCH /requests/{id}/status',
      send: (id: string) =>
        request(app).patch(`/api/v1/requests/${id}/status`).set(fakeAgent).send({ status: 'closed' }),
    },
  ]

  it.each(cases)('$name leaves the database unchanged', async ({ send }) => {
    const id = await createRequest()
    const rowBefore = await readRow(id)

    const res = await send(id)

    expectProblem(res, 403)
    expect(res.body.detail).toBe('บทบาทไม่ตรงกับข้อมูลเจ้าหน้าที่')
    expect(await readRow(id)).toEqual(rowBefore)
    expect(await countEvents(id)).toBe(1)
  })
})

describe('404 when the request does not exist', () => {
  const cases = [
    { name: 'GET /requests/{id}', send: (id: string) => request(app).get(`/api/v1/requests/${id}`).set(requester) },
    {
      name: 'GET /requests/{id}/events',
      send: (id: string) => request(app).get(`/api/v1/requests/${id}/events`).set(requester),
    },
    // A real assignee, so the 404 comes from the request lookup and not from the assignee check.
    { name: 'PATCH /requests/{id}/assign', send: (id: string) => assign(id, ids.staffId) },
    { name: 'PATCH /requests/{id}/status', send: (id: string) => changeStatus(id, 'closed') },
  ]

  it.each(cases)('$name', async ({ send }) => {
    await createRequest() // the table is not empty, only this id is unknown
    const res = await send(randomUUID())
    expectProblem(res, 404)
  })
})

describe('GET /api/v1/requests filtering and pagination', () => {
  // created[0] is the oldest. created[1] and created[3] are assigned, the other three stay new.
  let created: string[]

  beforeEach(async () => {
    created = []
    for (let n = 1; n <= 5; n++) {
      created.push(await createRequest({ ...validRequest, title: `คำขอทดสอบหมายเลข ${n}` }))
    }
    for (const id of [created[1], created[3]]) {
      expect((await assign(id, ids.staffId)).status).toBe(200)
    }
  })

  type ListQuery = Record<string, string | number>
  const list = (query: ListQuery) => request(app).get('/api/v1/requests').query(query).set(agent)
  const idsOf = (res: request.Response) => res.body.data.map((r: { id: string }) => r.id)

  it('filters by status, newest first', async () => {
    const assigned = await list({ status: 'assigned' })
    expect(assigned.status).toBe(200)
    expect(idsOf(assigned)).toEqual([created[3], created[1]])
    expect(assigned.body.meta).toEqual({ page: 1, pageSize: 20, total: 2 })

    const fresh = await list({ status: 'new' })
    expect(idsOf(fresh)).toEqual([created[4], created[2], created[0]])
    expect(fresh.body.data.every((r: { status: string }) => r.status === 'new')).toBe(true)
    expect(fresh.body.meta.total).toBe(3)

    const closed = await list({ status: 'closed' })
    expect(closed.status).toBe(200)
    expect(closed.body).toEqual({ data: [], meta: { page: 1, pageSize: 20, total: 0 } })
  })

  it('splits all requests into pages with page, pageSize and total in meta', async () => {
    const pages = await Promise.all([1, 2, 3, 4].map((page) => list({ page, pageSize: 2 })))

    expect(pages.map((res) => res.status)).toEqual([200, 200, 200, 200])
    expect(pages.map(idsOf)).toEqual([[created[4], created[3]], [created[2], created[1]], [created[0]], []])
    expect(pages.map((res) => res.body.meta)).toEqual([1, 2, 3, 4].map((page) => ({ page, pageSize: 2, total: 5 })))
  })

  it('combines the status filter with pagination', async () => {
    const res = await list({ status: 'new', page: 2, pageSize: 2 })

    expect(res.status).toBe(200)
    expect(idsOf(res)).toEqual([created[0]])
    expect(res.body.meta).toEqual({ page: 2, pageSize: 2, total: 3 })
  })

  const invalidQueries: ListQuery[] = [{ status: 'done' }, { page: 0 }, { pageSize: 101 }]

  it.each(invalidQueries)('rejects an invalid query %o with 400', async (query) => {
    const res = await list(query)
    expectProblem(res, 400)
    expect(Object.keys(res.body.errors)).toEqual(Object.keys(query))
  })
})
