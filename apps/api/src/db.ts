import { pool } from './db/client.js'

// Re-exported so server.ts and db.int.test.ts keep importing from './db.js'.
export { pool }

export async function checkDb(): Promise<{ latencyMs: number }> {
  const start = performance.now()
  await pool.query('SELECT 1')
  return { latencyMs: Math.round(performance.now() - start) }
}
