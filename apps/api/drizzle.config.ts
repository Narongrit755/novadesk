import { defineConfig } from 'drizzle-kit'

// Load the root .env for local runs. CI has no .env file and sets DATABASE_URL directly.
try {
  process.loadEnvFile('../../.env')
} catch {
  // no .env file: rely on variables already set in the environment
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? '',
  },
})
