import pg from 'pg'
import { env } from './env.js'

const TIMEOUT_MS = 2000

export const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  connectionTimeoutMillis: TIMEOUT_MS,
  query_timeout: TIMEOUT_MS,
})

// An idle client can error (e.g. the DB restarts). Without a listener, pg re-emits it and crashes the process.
pool.on('error', (err) => {
  console.error('[db] idle client error:', err.message)
})

export async function checkDb(): Promise<{ latencyMs: number }> {
  const start = performance.now()
  await pool.query('SELECT 1')
  return { latencyMs: Math.round(performance.now() - start) }
}
