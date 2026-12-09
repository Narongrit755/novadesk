import { asc } from 'drizzle-orm'
import { Router } from 'express'

import { db } from '../db/client.js'
import { staff } from '../db/schema.js'

export const staffRouter = Router()

staffRouter.get('/', async (_req, res) => {
  const data = await db.select().from(staff).orderBy(asc(staff.name))
  res.json({ data, meta: { total: data.length } })
})
