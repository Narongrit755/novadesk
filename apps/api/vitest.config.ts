import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseEnv } from 'node:util'
import { defineConfig } from 'vitest/config'

// Load the root .env without overriding variables already set (e.g. in CI, where there is no .env file).
const envPath = fileURLToPath(new URL('../../.env', import.meta.url))
const fileEnv = existsSync(envPath) ? parseEnv(readFileSync(envPath, 'utf8')) : {}
for (const [key, value] of Object.entries(fileEnv)) {
  if (process.env[key] === undefined) process.env[key] = value
}

// Always use a separate test database: the dev database name with a _test suffix.
const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL?.replace(/\/([^/?]+)(\?.*)?$/, '/$1_test$2')
if (!testDatabaseUrl?.includes('_test')) {
  throw new Error('ต้องกำหนด TEST_DATABASE_URL ที่ชี้ไปยังฐานข้อมูลชื่อลงท้าย _test')
}
process.env.TEST_DATABASE_URL = testDatabaseUrl

export default defineConfig({
  test: {
    // New tests go in test/ (see apps/api/AGENTS.md); src/**/*.test.ts is kept for the existing tests.
    include: ['test/**/*.test.ts', 'src/**/*.test.ts'],
    environment: 'node',
    globalSetup: ['./test/global-setup.ts'],
    env: { DATABASE_URL: testDatabaseUrl },
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.test.ts', 'src/server.ts', 'src/db/seed.ts', 'src/db/migrate.ts'],
      thresholds: { lines: 80, functions: 80, branches: 70 },
    },
  },
})
