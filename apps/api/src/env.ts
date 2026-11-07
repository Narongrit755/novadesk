import { z } from 'zod'

const envSchema = z.object({
  DATABASE_URL: z.url(),
  API_PORT: z.coerce.number().int().positive().default(4000),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error('Invalid environment variables:', z.prettifyError(parsed.error))
  throw new Error('Invalid environment variables (check .env against .env.example)')
}

export const env = parsed.data
