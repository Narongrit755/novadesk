import { and, asc, count, desc, eq } from 'drizzle-orm'
import { Router } from 'express'
import * as z from 'zod'

import { db } from '../db/client.js'
import { requestCategory, requestEvents, requestPriority, serviceRequests, staff } from '../db/schema.js'
import { canAssign, canTransition, STATUSES } from '../domain/status.js'
import { getActor, requireRole } from '../http/auth.js'
import { HttpError } from '../http/problem.js'

// ---- Input schemas (docs/api/openapi.yaml). Strings are trimmed before length checks. ----

// PostgreSQL text cannot store U+0000 (error 22021), so reject it here as 400 instead of failing at the insert.
const noNul = (s: string) => !s.includes('\u0000')
const nulMessage = 'ข้อความมีอักขระที่ระบบไม่รองรับ'

const text = (min: number, max: number, message: string) =>
  z.string({ error: message }).trim().min(min, message).max(max, message).refine(noNul, nulMessage)

const optionalNote = z
  .string({ error: 'หมายเหตุต้องเป็นข้อความ' })
  .trim()
  .max(1000, 'หมายเหตุต้องไม่เกิน 1000 ตัวอักษร')
  .refine(noNul, nulMessage)
  .optional()

const createSchema = z.strictObject({
  title: text(5, 150, 'หัวข้อต้องมี 5-150 ตัวอักษร'),
  description: text(10, 5000, 'รายละเอียดต้องมี 10-5000 ตัวอักษร'),
  category: z.enum(requestCategory.enumValues, { error: 'กรุณาเลือกหมวดหมู่ให้ถูกต้อง' }),
  priority: z.enum(requestPriority.enumValues, { error: 'ความสำคัญไม่ถูกต้อง' }).default('medium'),
  requesterName: text(1, 100, 'กรุณากรอกชื่อผู้แจ้ง (ไม่เกิน 100 ตัวอักษร)'),
})

const listQuery = z.object({
  status: z.enum(STATUSES, { error: 'สถานะไม่ถูกต้อง' }).optional(),
  page: z.coerce.number({ error: 'page ไม่ถูกต้อง' }).int().min(1).default(1),
  pageSize: z.coerce.number({ error: 'pageSize ไม่ถูกต้อง' }).int().min(1).max(100).default(20),
})

const idParams = z.object({ id: z.uuid({ error: 'รหัสคำขอไม่ถูกต้อง' }) })

const assignSchema = z.strictObject({
  assigneeId: z.uuid({ error: 'กรุณาเลือกเจ้าหน้าที่ผู้รับผิดชอบ' }),
  note: optionalNote,
})

const statusSchema = z.strictObject({
  status: z.enum(STATUSES, { error: 'สถานะไม่ถูกต้อง' }),
  note: optionalNote,
})

const notFound = () => new HttpError(404, 'Not Found', 'ไม่พบคำขอนี้')
const staleConflict = () => new HttpError(409, 'Conflict', 'สถานะของคำขอถูกเปลี่ยนไปแล้ว กรุณาโหลดข้อมูลใหม่')

async function findRequest(id: string) {
  const [row] = await db.select().from(serviceRequests).where(eq(serviceRequests.id, id)).limit(1)
  if (!row) throw notFound()
  return row
}

export const requestsRouter = Router()

requestsRouter.get('/', async (req, res) => {
  const { status, page, pageSize } = listQuery.parse(req.query)
  const where = status ? eq(serviceRequests.status, status) : undefined
  const [data, total] = await Promise.all([
    db
      .select()
      .from(serviceRequests)
      .where(where)
      .orderBy(desc(serviceRequests.createdAt), desc(serviceRequests.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.$count(serviceRequests, where),
  ])
  res.json({ data, meta: { page, pageSize, total } })
})

requestsRouter.post('/', async (req, res) => {
  const input = createSchema.parse(req.body)
  const actor = await getActor(req)

  // ADR-0001: the request and its first event are written in one transaction.
  const created = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(serviceRequests)
      .values({ ...input, requesterId: actor.id })
      .returning()
    await tx.insert(requestEvents).values({ requestId: row.id, actorId: actor.id, fromStatus: null, toStatus: 'new' })
    return row
  })

  res.status(201).location(`/api/v1/requests/${created.id}`).json(created)
})

// Must be registered before '/:id', otherwise 'summary' is parsed as a request id.
// No parameters in the contract, so there is no input to validate.
requestsRouter.get('/summary', async (_req, res) => {
  const rows = await db
    .select({ status: serviceRequests.status, total: count() })
    .from(serviceRequests)
    .groupBy(serviceRequests.status)
  const totals = new Map(rows.map((row) => [row.status, row.total]))
  // Every status appears in the response; statuses with no requests are 0.
  const data = Object.fromEntries(STATUSES.map((status) => [status, totals.get(status) ?? 0]))
  res.json({ data })
})

requestsRouter.get('/:id', async (req, res) => {
  const { id } = idParams.parse(req.params)
  res.json(await findRequest(id))
})

requestsRouter.get('/:id/events', async (req, res) => {
  const { id } = idParams.parse(req.params)
  await findRequest(id)
  const data = await db
    .select()
    .from(requestEvents)
    .where(eq(requestEvents.requestId, id))
    .orderBy(asc(requestEvents.createdAt), asc(requestEvents.id))
  res.json({ data, meta: { total: data.length } })
})

requestsRouter.patch('/:id/assign', requireRole('agent'), async (req, res) => {
  const { id } = idParams.parse(req.params)
  const { assigneeId, note } = assignSchema.parse(req.body)
  const actor = await getActor(req, 'agent')

  const [assignee] = await db.select().from(staff).where(eq(staff.id, assigneeId)).limit(1)
  if (!assignee || assignee.role !== 'agent') {
    throw new HttpError(400, 'Bad Request', 'ข้อมูลไม่ผ่านการตรวจสอบ', {
      assigneeId: ['ผู้รับผิดชอบต้องเป็นเจ้าหน้าที่บทบาท agent'],
    })
  }

  const updated = await db.transaction(async (tx) => {
    const [current] = await tx.select().from(serviceRequests).where(eq(serviceRequests.id, id)).limit(1)
    if (!current) throw notFound()
    if (!canAssign(current.status)) {
      throw new HttpError(409, 'Conflict', `มอบหมายไม่ได้เมื่อคำขอมีสถานะ ${current.status}`)
    }
    // Guard against concurrent changes: only update if the status is still what we read.
    const [row] = await tx
      .update(serviceRequests)
      .set({ assigneeId, status: 'assigned', updatedAt: new Date() })
      .where(and(eq(serviceRequests.id, id), eq(serviceRequests.status, current.status)))
      .returning()
    if (!row) throw staleConflict()
    await tx.insert(requestEvents).values({
      requestId: id,
      actorId: actor.id,
      fromStatus: current.status,
      toStatus: 'assigned',
      note: note || null,
    })
    return row
  })

  res.json(updated)
})

requestsRouter.patch('/:id/status', requireRole('agent'), async (req, res) => {
  const { id } = idParams.parse(req.params)
  const { status: to, note } = statusSchema.parse(req.body)
  const actor = await getActor(req, 'agent')

  const updated = await db.transaction(async (tx) => {
    const [current] = await tx.select().from(serviceRequests).where(eq(serviceRequests.id, id)).limit(1)
    if (!current) throw notFound()
    if (!canTransition(current.status, to)) {
      throw new HttpError(409, 'Conflict', `ไม่สามารถเปลี่ยนสถานะจาก ${current.status} เป็น ${to} ได้`)
    }
    const [row] = await tx
      .update(serviceRequests)
      .set({ status: to, updatedAt: new Date() })
      .where(and(eq(serviceRequests.id, id), eq(serviceRequests.status, current.status)))
      .returning()
    if (!row) throw staleConflict()
    await tx.insert(requestEvents).values({
      requestId: id,
      actorId: actor.id,
      fromStatus: current.status,
      toStatus: to,
      note: note || null,
    })
    return row
  })

  res.json(updated)
})
