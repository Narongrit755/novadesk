import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseEnv } from 'node:util'
import { defineConfig } from 'vitest/config'

// Load the root .env for integration tests, without overriding variables already set (e.g. in CI).
const envPath = fileURLToPath(new URL('../../.env', import.meta.url))
const fileEnv = existsSync(envPath) ? parseEnv(readFileSync(envPath, 'utf8')) : {}
const env = Object.fromEntries(Object.entries(fileEnv).filter(([key]) => process.env[key] === undefined))

export default defineConfig({
  test: {
    // New tests go in test/ (see apps/api/AGENTS.md); src/**/*.test.ts is kept for the existing tests.
    include: ['test/**/*.test.ts', 'src/**/*.test.ts'],
    env,
  },
})
