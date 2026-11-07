import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// Needs a running PostgreSQL (`npm run db:up`). Skipped when DATABASE_URL is not set.
describe.skipIf(!process.env.DATABASE_URL)('checkDb against real PostgreSQL', () => {
  // Imported lazily: db.ts validates env on load and would throw when DATABASE_URL is missing.
  let db: typeof import('./db.js')

  beforeAll(async () => {
    db = await import('./db.js')
  })

  afterAll(async () => {
    await db?.pool.end()
  })

  it('runs SELECT 1 and reports latency', async () => {
    const { latencyMs } = await db.checkDb()

    expect(latencyMs).toBeGreaterThanOrEqual(0)
  })
})
