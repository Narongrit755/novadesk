import { expect, test } from '@playwright/test'

// Visual Regression: ภาพอ้างอิงขึ้นกับระบบปฏิบัติการและฟอนต์ จึงแยกด้วย Tag @visual
// เกณฑ์ 0.01% (ประมาณ 74 พิกเซลของภาพ 1024x719): เปลี่ยนปุ่ม "ส่งคำขอ" เป็น "ส่งเรื่อง" ต่างกัน 380 พิกเซล (0.05%)
// เกณฑ์ 1% ตามตัวอย่างเดิมจึงหลวมเกินไปจนจับการเปลี่ยนข้อความไม่ได้
test('หน้าแจ้งคำขอตรงกับภาพอ้างอิง', { tag: '@visual' }, async ({ page }) => {
  await page.goto('/requests/new')
  await expect(page.getByRole('heading', { name: 'แจ้งคำขอ' })).toBeVisible()
  await expect(page.getByRole('main')).toHaveScreenshot('new-request-form.png', { maxDiffPixelRatio: 0.0001 })
})
