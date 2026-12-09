import { expect, test } from '@playwright/test'

// E2E of the title search on /requests (Capstone, AC-16 and AC-19). Same rules as Lab 13.1: role, label
// or test id selectors and web-first assertions only. The database is shared with earlier runs, so the
// term contains a timestamp that only this run's request has.

test('S3: requester finds a request by title, keeps the term across filters and clears it', async ({ page }) => {
  const stamp = Date.now()
  const term = `ค้นหา-${stamp}`
  const title = `E2E: โปรเจกเตอร์ห้องอบรมไม่ติด ${term}`

  // Given a request with a unique title exists
  await page.goto('/requests/new')
  await page.getByLabel('หัวข้อ').fill(title)
  await page.getByLabel('รายละเอียด').fill('เปิดเครื่องแล้วไม่มีภาพขึ้นที่จอเลย')
  await page.getByLabel('หมวดหมู่').selectOption({ label: 'ไอที' })
  await page.getByLabel('ชื่อผู้แจ้ง').fill('สมชาย ใจดี')
  await page.getByRole('button', { name: 'ส่งคำขอ' }).click()
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()

  // When the requester searches the list for the term
  await page.goto('/requests')
  await page.getByLabel('ค้นหาจากหัวข้อ').fill(term)
  await page.getByRole('button', { name: 'ค้นหา', exact: true }).click()

  // Then only that request is listed
  await expect(page).toHaveURL(/[?&]q=/)
  const results = page.getByRole('main').getByRole('listitem')
  await expect(results).toHaveCount(1)
  await expect(results.first()).toContainText(title)
  await expect(page.getByText('พบ 1 รายการ')).toBeVisible()

  // When they also pick the status filter "ใหม่", the term is kept (AC-16)
  await page.getByRole('navigation', { name: 'ตัวกรองสถานะ' }).getByRole('link', { name: 'ใหม่' }).click()
  await expect(page).toHaveURL(/status=new/)
  await expect(page).toHaveURL(/[?&]q=/)
  await expect(results).toHaveCount(1)
  await expect(page.getByLabel('ค้นหาจากหัวข้อ')).toHaveValue(term)

  // When they search for something no title contains, they see the empty state (AC-19)
  const missing = `ไม่มีจริง-${stamp}`
  await page.getByLabel('ค้นหาจากหัวข้อ').fill(missing)
  await page.getByRole('button', { name: 'ค้นหา', exact: true }).click()
  await expect(page.getByText(`ไม่พบคำขอที่ตรงกับ “${missing}”`)).toBeVisible()
  await expect(results).toHaveCount(0)

  // And "ล้างการค้นหา" removes the term but keeps the status filter
  await page.getByRole('link', { name: 'ล้างการค้นหา' }).click()
  await expect(page).toHaveURL(/\/requests\?status=new$/)
  await expect(page.getByLabel('ค้นหาจากหัวข้อ')).toHaveValue('')
})
