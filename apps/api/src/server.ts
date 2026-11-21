import { createApp } from './app.js'
import { checkDb, pool } from './db.js'
import { env } from './env.js'

const app = createApp({ checkDb })

const server = app.listen(env.API_PORT, () => {
  console.log(`NovaDesk API listening on http://localhost:${env.API_PORT}`)
})

function shutdown(signal: NodeJS.Signals) {
  console.log(`${signal} received, shutting down`)
  server.close(() => {
    pool.end().finally(() => process.exit(0))
  })
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
