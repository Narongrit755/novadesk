import { eq } from 'drizzle-orm'
import type { Request, RequestHandler } from 'express'
import * as z from 'zod'

import { db } from '../db/client.js'
import { staff } from '../db/schema.js'
import { HttpError } from './problem.js'

export type Role = 'requester' | 'agent'
export type AuthUser = { email: string; role: Role }

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser
  }
}

const headersSchema = z.object({
  email: z.email(),
  role: z.enum(['requester', 'agent']),
})

// Mock Auth (Day 1-2): identity comes from headers. Swap this file for SSO later.
// Checks only the headers, without touching the database, so 401/403 tests need no DB.
export const mockAuth: RequestHandler = (req, _res, next) => {
  const parsed = headersSchema.safeParse({ email: req.get('x-user-email'), role: req.get('x-user-role') })
  if (!parsed.success) {
    throw new HttpError(401, 'Unauthorized', 'ต้องส่ง Header x-user-email และ x-user-role ที่ถูกต้อง')
  }
  req.user = { email: parsed.data.email.toLowerCase(), role: parsed.data.role }
  next()
}

export function requireRole(role: Role): RequestHandler {
  return (req, _res, next) => {
    if (req.user?.role !== role) {
      throw new HttpError(403, 'Forbidden', 'บทบาทนี้ไม่มีสิทธิ์ทำรายการนี้')
    }
    next()
  }
}

// The staff row of the caller, needed when writing (requester_id, actor_id).
// With `role`, the staff row must also have that role, so a requester cannot act as an agent by
// changing the x-user-role header (actor_id in the timeline must be an agent).
export async function getActor(req: Request, role?: Role) {
  const email = req.user?.email
  if (!email) throw new HttpError(401, 'Unauthorized', 'ไม่พบตัวตนผู้ใช้')
  const [actor] = await db.select().from(staff).where(eq(staff.email, email)).limit(1)
  if (!actor) throw new HttpError(401, 'Unauthorized', 'ไม่พบผู้ใช้นี้ในระบบ')
  if (role && actor.role !== role) throw new HttpError(403, 'Forbidden', 'บทบาทไม่ตรงกับข้อมูลเจ้าหน้าที่')
  return actor
}
