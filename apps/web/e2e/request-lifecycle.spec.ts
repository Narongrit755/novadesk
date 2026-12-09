import { expect, test } from '@playwright/test'

// E2E of the main journey (Lab 13.1). Selectors are role, label or test id only; waiting is done by
// web-first assertions, never by fixed timeouts. Each test starts in a new context, so the mock session
// is the requester until the test switches role.

test('S1: requester creates a request, agent assigns it and moves it to resolved', async ({ page }) => {
  const title = `E2E: เครื่องพิมพ์ชั้น 3 ใช้งานไม่ได้ ${Date.now()}`

  // Given the requester opens /requests/new
  await page.goto('/requests/new')

  // When they fill in the whole form and submit
  await page.getByLabel('หัวข้อ').fill(title)
  await page.getByLabel('รายละเอียด').fill('กระดาษติดและขึ้นไฟสีแดงตลอดตั้งแต่เช้า')
  await page.getByLabel('หมวดหมู่').selectOption({ label: 'ไอที' })
  await page.getByLabel('ความสำคัญ').selectOption({ label: 'สูง' })
  await page.getByLabel('ชื่อผู้แจ้ง').fill('สมชาย ใจดี')
  await page.getByRole('button', { name: 'ส่งคำขอ' }).click()

  // Then they see the detail page with status "ใหม่"
  await expect(page).toHaveURL(/\/requests\/[0-9a-f-]{36}$/)
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  await expect(page.getByTestId('status-badge')).toHaveText('ใหม่')

  // When they switch to the agent role
  await page.getByRole('button', { name: 'สลับเป็น เจ้าหน้าที่' }).click()
  await expect(page.getByRole('heading', { name: 'การจัดการงาน' })).toBeVisible()

  // and assign the request (the seed has no "กมล ศรีสุข (IT Support)", so an existing agent is used)
  await page.getByLabel('มอบหมายให้').selectOption({ label: 'วิชัย ช่วยเหลือ' })
  await page.getByRole('button', { name: 'มอบหมาย', exact: true }).click()
  await expect(page.getByTestId('status-badge')).toHaveText('มอบหมายแล้ว')

  // then move it to in progress and resolved
  await page.getByRole('button', { name: 'เปลี่ยนเป็น กำลังดำเนินการ' }).click()
  await expect(page.getByTestId('status-badge')).toHaveText('กำลังดำเนินการ')
  await page.getByRole('button', { name: 'เปลี่ยนเป็น แก้ไขแล้ว' }).click()

  // Then the badge shows "แก้ไขแล้ว" and the timeline has 4 entries
  await expect(page.getByTestId('status-badge')).toHaveText('แก้ไขแล้ว')
  const timeline = page.getByTestId('timeline').getByRole('listitem')
  await expect(timeline).toHaveCount(4)
  await expect(timeline.last()).toContainText('กำลังดำเนินการ → แก้ไขแล้ว')
})

test('S2: description that is too short after trimming shows the API validation error', async ({ page }) => {
  // Given the requester opens /requests/new
  await page.goto('/requests/new')

  // When the description is leading spaces plus short text (long enough for the browser, short after trim)
  await page.getByLabel('หัวข้อ').fill(`E2E: แอร์ห้องประชุมไม่เย็น ${Date.now()}`)
  await page.getByLabel('รายละเอียด').fill(`${' '.repeat(20)}สั้น`)
  await page.getByLabel('หมวดหมู่').selectOption({ label: 'อาคารสถานที่' })
  await page.getByLabel('ชื่อผู้แจ้ง').fill('สมชาย ใจดี')
  await page.getByRole('button', { name: 'ส่งคำขอ' }).click()

  // Then the alert inside <main> shows the Problem Details summary. Scoped to main because Next.js
  // also renders a route announcer with role="alert".
  await expect(page.getByRole('main').getByRole('alert')).toHaveText('ข้อมูลไม่ผ่านการตรวจสอบ')
  await expect(page.getByLabel('รายละเอียด')).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByRole('main').getByText('รายละเอียดต้องมี 10-5000 ตัวอักษร')).toBeVisible()
  await expect(page).toHaveURL(/\/requests\/new$/)
})
