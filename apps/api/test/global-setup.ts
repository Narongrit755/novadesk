import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { Pool } from 'pg'

// รัน Migration ลงฐานข้อมูลทดสอบครั้งเดียวก่อนเริ่มทุก Test (ค่ามาจาก vitest.config.ts)
export async function setup() {
  const pool = new Pool({ connectionString: process.env.TEST_DATABASE_URL })
  await migrate(drizzle(pool), { migrationsFolder: './drizzle' })
  await pool.end()
}
