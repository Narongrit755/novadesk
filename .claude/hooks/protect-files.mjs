// PreToolUse hook: กันไม่ให้ Agent แก้ไฟล์ที่ทีมกำหนดว่าห้ามแตะ
import { readFileSync } from 'node:fs'

const input = JSON.parse(readFileSync(0, 'utf8'))
const filePath = (input.tool_input?.file_path ?? '').replaceAll('\\', '/')

const rules = [
  { test: /\/\.env($|\.)/, reason: 'ห้ามแก้ไฟล์ .env ให้แก้ .env.example แล้วแจ้งผู้ใช้แทน' },
  {
    test: /\/apps\/api\/drizzle\/.+\.sql$/,
    reason: 'ห้ามแก้ Migration ที่สร้างแล้ว ให้แก้ schema.ts แล้วรัน npm run db:generate',
  },
  { test: /\/docs\/api\/openapi\.yaml$/, reason: 'สเปก API เป็นสัญญาของทีม ต้องเปิด PR แยกและให้คนอนุมัติ' },
]

const hit = rules.find((r) => r.test.test(filePath))
if (hit && !filePath.endsWith('.env.example')) {
  console.error(`Blocked by protect-files hook: ${hit.reason} (${filePath})`)
  process.exit(2)
}
process.exit(0)
