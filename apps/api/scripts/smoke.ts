// Smoke test against a running API (npm run dev:api). Prints one status code per step.
// Usage: npm run smoke -w @novadesk/api   (API_BASE_URL defaults to http://localhost:4000)

const BASE = process.env.API_BASE_URL ?? 'http://localhost:4000'
const requester = { 'x-user-email': 'somchai@example.com', 'x-user-role': 'requester' }
const agent = { 'x-user-email': 'wichai@example.com', 'x-user-role': 'agent' }

let failures = 0

async function call(
  label: string,
  method: string,
  path: string,
  headers: Record<string, string>,
  expected: number,
  body?: unknown,
) {
  const res = await fetch(BASE + path, {
    method,
    headers: { ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const ok = res.status === expected
  if (!ok) failures++
  console.log(
    `${label.padEnd(28)} ${method.padEnd(5)} ${path.slice(0, 40).padEnd(40)} -> ${res.status}${ok ? '' : `  (expected ${expected})`}`,
  )
  const text = await res.text()
  return text ? JSON.parse(text) : undefined
}

const created = await call('create (requester)', 'POST', '/api/v1/requests', requester, 201, {
  title: 'Smoke test: แอร์ห้องประชุมไม่เย็น',
  description: 'สร้างจาก scripts/smoke.ts เพื่อตรวจเส้นทางหลักของ API',
  category: 'facility',
  priority: 'high',
  requesterName: 'สมชาย ใจดี',
})
const id: string = created?.id
await call('invalid body', 'POST', '/api/v1/requests', requester, 400, { title: 'สั้น' })
const staffList = await call('list staff', 'GET', '/api/v1/staff', requester, 200)
const assigneeId: string = staffList?.data?.find((s: { email: string }) => s.email === agent['x-user-email'])?.id

const path = `/api/v1/requests/${id}`
await call('assign as requester', 'PATCH', `${path}/assign`, requester, 403, { assigneeId })
await call('skip to resolved', 'PATCH', `${path}/status`, agent, 409, { status: 'resolved' })
await call('assign as agent', 'PATCH', `${path}/assign`, agent, 200, { assigneeId, note: 'smoke: มอบหมาย' })
await call('start work', 'PATCH', `${path}/status`, agent, 200, { status: 'in_progress' })
await call('resolve', 'PATCH', `${path}/status`, agent, 200, { status: 'resolved', note: 'smoke: แก้ไขแล้ว' })
const timeline = await call('timeline', 'GET', `${path}/events`, requester, 200)
console.log(`timeline events = ${timeline?.data?.length}`)

if (failures > 0) {
  console.error(`${failures} step(s) returned an unexpected status`)
  process.exitCode = 1
}
