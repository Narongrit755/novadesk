import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

import { createApp } from '../src/app.js'
import { db, pool } from '../src/db/client.js'
import { serviceRequests } from '../src/db/schema.js'
import type { RequestStatus } from '../src/domain/status.js'
import { agent, requester, resetDb } from './helpers.js'

// GET /api/v1/requests?q= (operationId: listRequests, parameter SearchQuery), AC-15 to AC-18.
// Runs against the real test database: the search must behave the same way PostgreSQL's ILIKE does.
const app = createApp({ checkDb: async () => ({ latencyMs: 0 }) })

// Oldest first: the list is newest first, so 'ลืมรหัสผ่านอีเมล' comes back first and the first title last.
const rows: { title: string; status?: RequestStatus }[] = [
  { title: 'เครื่องพิมพ์ชั้น 3 ใช้งานไม่ได้' },
  { title: 'ขอเปลี่ยนเครื่องพิมพ์ห้องประชุม', status: 'resolved' },
  { title: 'Printer on floor 5 is jammed' },
  { title: 'ขอส่วนลด 50% ค่าอบรมภายนอก' },
  { title: 'เปิดไฟล์ report_v2 ไม่ได้' },
  { title: 'โฟลเดอร์ C:\\share เปิดไม่ได้' },
  { title: "คำขอของ O'Brien ด่วนมาก" },
  // A second resolved request that does not match: status alone must not be enough to pass AC-16.
  { title: 'ลืมรหัสผ่านอีเมล', status: 'resolved' },
]

beforeEach(async () => {
  const { requesterId } = await resetDb()
  const start = Date.UTC(2026, 0, 1)
  await db.insert(serviceRequests).values(
    rows.map((row, i) => ({
      title: row.title,
      description: 'รายละเอียดสำหรับทดสอบการค้นหา',
      category: 'it' as const,
      status: row.status ?? 'new',
      requesterName: 'สมชาย ใจดี',
      requesterId,
      createdAt: new Date(start + i * 60_000),
    })),
  )
})

afterAll(async () => {
  await pool.end()
})

const search = (query: Record<string, string | string[]>, headers = requester) =>
  request(app).get('/api/v1/requests').query(query).set(headers)

const titles = (res: request.Response) => res.body.data.map((r: { title: string }) => r.title)

// title is required by ProblemDetails in the contract (found by api-contract-reviewer on #40).
const problemTitles: Record<number, string> = { 400: 'Bad Request', 401: 'Unauthorized' }

function expectProblem(res: request.Response, status: number) {
  expect(res.status).toBe(status)
  expect(res.headers['content-type']).toMatch(/application\/problem\+json/)
  expect(res.body).toMatchObject({ type: 'about:blank', title: problemTitles[status], status })
}

describe('GET /api/v1/requests?q= - 200 (AC-15)', () => {
  it('returns only requests whose title contains the term, newest first', async () => {
    const res = await search({ q: 'เครื่องพิมพ์' })
    expect(res.status).toBe(200)
    expect(titles(res)).toEqual(['ขอเปลี่ยนเครื่องพิมพ์ห้องประชุม', 'เครื่องพิมพ์ชั้น 3 ใช้งานไม่ได้'])
    expect(res.body.meta).toEqual({ page: 1, pageSize: 20, total: 2 })
  })

  it('ignores letter case', async () => {
    for (const q of ['printer', 'PRINTER', 'JaMmEd']) {
      const res = await search({ q }, agent)
      expect(titles(res)).toEqual(['Printer on floor 5 is jammed'])
    }
  })

  it('trims spaces around the term', async () => {
    const res = await search({ q: '   เครื่องพิมพ์   ' })
    expect(res.body.meta.total).toBe(2)
  })

  it('counts and pages only the matching requests', async () => {
    const res = await search({ q: 'เครื่องพิมพ์', page: '2', pageSize: '1' })
    expect(titles(res)).toEqual(['เครื่องพิมพ์ชั้น 3 ใช้งานไม่ได้'])
    expect(res.body.meta).toEqual({ page: 2, pageSize: 1, total: 2 })
  })

  it('returns an empty list when nothing matches', async () => {
    const res = await search({ q: 'ไม่มีคำนี้ในหัวข้อใดเลย' })
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ data: [], meta: { page: 1, pageSize: 20, total: 0 } })
  })

  it('still lists every request when q is not sent', async () => {
    const res = await search({})
    expect(res.body.meta.total).toBe(rows.length)
  })
})

describe('GET /api/v1/requests?q=&status= - 200 (AC-16)', () => {
  it('matches both the term and the status', async () => {
    const res = await search({ q: 'เครื่องพิมพ์', status: 'resolved' })
    expect(titles(res)).toEqual(['ขอเปลี่ยนเครื่องพิมพ์ห้องประชุม'])
    expect(res.body.meta.total).toBe(1)
  })
})

describe('GET /api/v1/requests?q= - special characters are literal (AC-18)', () => {
  it.each([
    ['%', 'ขอส่วนลด 50% ค่าอบรมภายนอก'],
    ['50%', 'ขอส่วนลด 50% ค่าอบรมภายนอก'],
    ['_', 'เปิดไฟล์ report_v2 ไม่ได้'],
    ['\\', 'โฟลเดอร์ C:\\share เปิดไม่ได้'],
    ["O'Brien", "คำขอของ O'Brien ด่วนมาก"],
  ])('q=%s matches only the title that contains it', async (q, title) => {
    const res = await search({ q })
    expect(res.status).toBe(200)
    expect(titles(res)).toEqual([title])
  })

  it.each(["' OR 1=1 --", "%' OR '1'='1", '"; DROP TABLE service_requests; --'])(
    'treats SQL-looking input as plain text: %s',
    async (q) => {
      const res = await search({ q })
      expect(res.status).toBe(200)
      expect(res.body.meta.total).toBe(0)
    },
  )

  it('leaves the table intact after SQL-looking input', async () => {
    await search({ q: '"; DROP TABLE service_requests; --' })
    const res = await search({})
    expect(res.body.meta.total).toBe(rows.length)
  })
})

describe('GET /api/v1/requests?q= - 400 Validation Failed (AC-17)', () => {
  it.each([
    ['empty', ''],
    ['only spaces', '    '],
    ['longer than 100 characters', 'ก'.repeat(101)],
  ])('rejects a term that is %s', async (_case, q) => {
    const res = await search({ q })
    expectProblem(res, 400)
    expect(res.body.errors.q).toEqual(['คำค้นต้องมี 1-100 ตัวอักษร'])
  })

  it('accepts exactly 100 characters', async () => {
    const res = await search({ q: 'ก'.repeat(100) })
    expect(res.status).toBe(200)
  })

  it('rejects a NUL character', async () => {
    const res = await search({ q: 'เครื่อง\u0000พิมพ์' })
    expectProblem(res, 400)
    expect(res.body.errors.q).toEqual(['ข้อความมีอักขระที่ระบบไม่รองรับ'])
  })

  it('rejects q sent more than once', async () => {
    const res = await search({ q: ['เครื่อง', 'พิมพ์'] })
    expectProblem(res, 400)
    expect(res.body.errors.q).toBeDefined()
  })
})

describe('GET /api/v1/requests?q= - 401 Unauthorized (Mock Auth)', () => {
  it('rejects a search without identity headers', async () => {
    const res = await request(app).get('/api/v1/requests').query({ q: 'เครื่องพิมพ์' })
    expectProblem(res, 401)
  })
})
