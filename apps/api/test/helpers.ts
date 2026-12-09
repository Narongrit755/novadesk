import { sql } from 'drizzle-orm'

import { db } from '../src/db/client.js'
import { staff } from '../src/db/schema.js'

export const requester = { 'x-user-email': 'somchai@example.com', 'x-user-role': 'requester' }
export const agent = { 'x-user-email': 'kamol@novadesk.local', 'x-user-role': 'agent' }

// Empties the test database and adds the two staff members the Mock Auth headers above refer to.
// POST and PATCH look the caller up in staff (getActor), so both must exist.
export async function resetDb() {
  if (!process.env.DATABASE_URL?.includes('_test')) throw new Error('resetDb ใช้ได้กับฐานข้อมูลทดสอบเท่านั้น')
  await db.execute(sql`TRUNCATE request_events, service_requests, staff RESTART IDENTITY CASCADE`)
  const [r, s] = await db
    .insert(staff)
    .values([
      { name: 'สมชาย ใจดี', email: 'somchai@example.com', role: 'requester' },
      { name: 'กมล ศรีสุข', email: 'kamol@novadesk.local', role: 'agent' },
    ])
    .returning()
  return { requesterId: r.id, staffId: s.id }
}

export const validRequest = {
  title: 'เครื่องพิมพ์ชั้น 3 ใช้งานไม่ได้',
  description: 'กระดาษติดและขึ้นไฟสีแดงตลอดตั้งแต่เช้า',
  category: 'it',
  priority: 'high',
  requesterName: 'สมชาย ใจดี',
}
