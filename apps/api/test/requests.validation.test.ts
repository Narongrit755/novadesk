import request from 'supertest'
import { describe, expect, it } from 'vitest'

import { createApp } from '../src/app.js'

// These cases are rejected by Mock Auth, role checks or Zod before any database access,
// so they run without a database.
const app = createApp({ checkDb: async () => ({ latencyMs: 0 }) })

const requester = { 'x-user-email': 'somchai@example.com', 'x-user-role': 'requester' }
const agent = { 'x-user-email': 'wichai@example.com', 'x-user-role': 'agent' }
const someId = '10000000-0000-4000-8000-000000000001'

const validBody = {
  title: 'แอร์ห้องประชุมไม่เย็น',
  description: 'เปิดแอร์แล้วมีแต่ลม ไม่เย็นเลย',
  category: 'facility',
  requesterName: 'สมชาย ใจดี',
}

function expectProblem(res: request.Response, status: number) {
  expect(res.status).toBe(status)
  expect(res.headers['content-type']).toMatch(/application\/problem\+json/)
  expect(res.body).toMatchObject({ type: 'about:blank', status })
}

describe('401 Unauthorized (Mock Auth)', () => {
  it('rejects requests without identity headers', async () => {
    const res = await request(app).get('/api/v1/requests')
    expectProblem(res, 401)
  })

  it('rejects an unknown role', async () => {
    const res = await request(app)
      .get('/api/v1/staff')
      .set({ ...requester, 'x-user-role': 'admin' })
    expectProblem(res, 401)
  })

  it('rejects a malformed email', async () => {
    const res = await request(app)
      .get('/api/v1/staff')
      .set({ ...requester, 'x-user-email': 'not-an-email' })
    expectProblem(res, 401)
  })
})

describe('400 Validation Failed (Zod)', () => {
  it('returns field errors for an invalid body', async () => {
    const res = await request(app)
      .post('/api/v1/requests')
      .set(requester)
      .send({ ...validBody, title: 'แอร์', category: 'garden' })
    expectProblem(res, 400)
    expect(res.body.detail).toBe('ข้อมูลไม่ผ่านการตรวจสอบ')
    expect(res.body.errors.title[0]).toBe('หัวข้อต้องมี 5-150 ตัวอักษร')
    expect(res.body.errors.category).toBeDefined()
  })

  it('trims whitespace before checking length', async () => {
    const res = await request(app)
      .post('/api/v1/requests')
      .set(requester)
      .send({ ...validBody, description: `${' '.repeat(40)}สั้น` })
    expectProblem(res, 400)
    expect(res.body.errors.description).toBeDefined()
  })

  it('rejects unknown fields (additionalProperties: false)', async () => {
    const res = await request(app)
      .post('/api/v1/requests')
      .set(requester)
      .send({ ...validBody, attachment: 'file.pdf' })
    expectProblem(res, 400)
  })

  it('rejects a request id that is not a uuid', async () => {
    const res = await request(app).get('/api/v1/requests/abc').set(requester)
    expectProblem(res, 400)
    expect(res.body.errors.id).toBeDefined()
  })

  it('rejects an invalid status value', async () => {
    const res = await request(app).patch(`/api/v1/requests/${someId}/status`).set(agent).send({ status: 'done' })
    expectProblem(res, 400)
    expect(res.body.errors.status).toBeDefined()
  })

  it('rejects malformed JSON', async () => {
    const res = await request(app)
      .post('/api/v1/requests')
      .set(requester)
      .set('content-type', 'application/json')
      .send('{"title": ')
    expectProblem(res, 400)
  })
})

// PostgreSQL text cannot store U+0000 (error 22021). Without this check the insert fails and the API answers 500.
describe('400 for text containing U+0000', () => {
  const nul = 'ข้อความ\u0000ที่มี NUL'

  it.each(['title', 'description', 'requesterName'])('rejects %s on create', async (field) => {
    const res = await request(app)
      .post('/api/v1/requests')
      .set(requester)
      .send({ ...validBody, [field]: nul })
    expectProblem(res, 400)
    expect(res.body.errors).toEqual({ [field]: ['ข้อความมีอักขระที่ระบบไม่รองรับ'] })
  })

  it('rejects the note on assign', async () => {
    const res = await request(app)
      .patch(`/api/v1/requests/${someId}/assign`)
      .set(agent)
      .send({ assigneeId: someId, note: nul })
    expectProblem(res, 400)
    expect(res.body.errors).toEqual({ note: ['ข้อความมีอักขระที่ระบบไม่รองรับ'] })
  })

  it('rejects the note on status change', async () => {
    const res = await request(app)
      .patch(`/api/v1/requests/${someId}/status`)
      .set(agent)
      .send({ status: 'closed', note: nul })
    expectProblem(res, 400)
    expect(res.body.errors).toEqual({ note: ['ข้อความมีอักขระที่ระบบไม่รองรับ'] })
  })
})

describe('403 Forbidden (requireRole)', () => {
  it('does not let a requester assign (AC-07)', async () => {
    const res = await request(app)
      .patch(`/api/v1/requests/${someId}/assign`)
      .set(requester)
      .send({ assigneeId: someId })
    expectProblem(res, 403)
  })

  it('does not let a requester change status (AC-07)', async () => {
    const res = await request(app).patch(`/api/v1/requests/${someId}/status`).set(requester).send({ status: 'closed' })
    expectProblem(res, 403)
  })
})

describe('404 for unknown API routes', () => {
  it('answers with Problem Details', async () => {
    const res = await request(app).get('/api/v1/nope').set(requester)
    expectProblem(res, 404)
  })
})
