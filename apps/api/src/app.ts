import express, { type Express } from 'express'

export type CheckDb = () => Promise<{ latencyMs: number }>

// Connection-refused errors are AggregateErrors with an empty message, so fall back to the error code.
function describeError(err: unknown): string {
  if (!(err instanceof Error)) return String(err)
  return err.message || (err as NodeJS.ErrnoException).code || err.name
}

export function createApp({ checkDb }: { checkDb: CheckDb }): Express {
  const app = express()

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' })
  })

  app.get('/health/db', async (_req, res) => {
    try {
      const { latencyMs } = await checkDb()
      res.json({ status: 'ok', db: 'up', latencyMs })
    } catch (err) {
      // Log details server-side only; never expose connection errors to clients.
      console.error('[health/db] database check failed:', describeError(err))
      res.status(503).json({ status: 'error', db: 'down' })
    }
  })

  return app
}
