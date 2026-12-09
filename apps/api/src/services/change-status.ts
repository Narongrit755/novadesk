import { and, eq } from 'drizzle-orm'

import { db } from '../db/client.js'
import { requestEvents, serviceRequests } from '../db/schema.js'
import type { RequestStatus } from '../domain/status.js'
import { HttpError } from '../http/problem.js'

type ServiceRequest = typeof serviceRequests.$inferSelect

export const notFound = () => new HttpError(404, 'Not Found', 'ไม่พบคำขอนี้')
const staleConflict = () => new HttpError(409, 'Conflict', 'สถานะของคำขอถูกเปลี่ยนไปแล้ว กรุณาโหลดข้อมูลใหม่')

type StatusChange = {
  requestId: string
  actorId: string
  note?: string
  // Checks the rule for this action against the current row and returns what to write.
  // Throws an HttpError (409) when the change is not allowed.
  decide: (current: ServiceRequest) => { status: RequestStatus; assigneeId?: string }
}

// ADR-0001: the only code that writes service_requests.status. The update and its request_events row
// are written in one transaction, and the update only applies if the status is still the one we read.
// A concurrent change makes it match 0 rows, which answers 409 instead of losing or duplicating history.
export async function changeStatus({ requestId, actorId, note, decide }: StatusChange) {
  return db.transaction(async (tx) => {
    const [current] = await tx.select().from(serviceRequests).where(eq(serviceRequests.id, requestId)).limit(1)
    if (!current) throw notFound()
    const { status, assigneeId } = decide(current)

    const [row] = await tx
      .update(serviceRequests)
      .set({ status, ...(assigneeId ? { assigneeId } : {}), updatedAt: new Date() })
      .where(and(eq(serviceRequests.id, requestId), eq(serviceRequests.status, current.status)))
      .returning()
    if (!row) throw staleConflict()

    await tx.insert(requestEvents).values({
      requestId,
      actorId,
      fromStatus: current.status,
      toStatus: status,
      note: note || null,
    })
    return row
  })
}
