import { db, pool } from './client.js'
import { staff } from './schema.js'

// Fictional staff for Mock Auth (x-user-email). Safe to run repeatedly: existing emails are skipped.
const seedStaff: (typeof staff.$inferInsert)[] = [
  { name: 'สมชาย ใจดี', email: 'somchai@example.com', role: 'requester' },
  { name: 'วิชัย ช่วยเหลือ', email: 'wichai@example.com', role: 'agent' },
  { name: 'มานี มีน้ำใจ', email: 'manee@example.com', role: 'agent' },
]

try {
  const inserted = await db
    .insert(staff)
    .values(seedStaff)
    .onConflictDoNothing({ target: staff.email })
    .returning({ email: staff.email })
  console.log(`[seed] staff: ${inserted.length} inserted, ${seedStaff.length - inserted.length} already present`)
} finally {
  await pool.end()
}
