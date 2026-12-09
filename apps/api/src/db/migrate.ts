import { fileURLToPath } from 'node:url'

import { migrate } from 'drizzle-orm/node-postgres/migrator'

import { db, pool } from './client.js'

// ใช้ใน Production Container: node apps/api/dist/db/migrate.js (ไม่ต้องมี drizzle-kit)
const migrationsFolder = fileURLToPath(new URL('../../drizzle', import.meta.url))

await migrate(db, { migrationsFolder })
console.log(`migrations applied from ${migrationsFolder}`)
await pool.end()
