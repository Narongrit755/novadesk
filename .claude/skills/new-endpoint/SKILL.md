---
name: new-endpoint
description: เพิ่ม Endpoint ใน apps/api ให้ตรงกับ operationId ใน docs/api/openapi.yaml พร้อม Zod Schema และ Test ใช้เมื่อผู้ใช้ขอสร้างหรือแก้ Endpoint ตามสเปก
disable-model-invocation: true
argument-hint: <operationId>
---

# เพิ่ม Endpoint ตามสัญญา: $ARGUMENTS

ทำตามขั้นตอนนี้ทีละขั้น และรายงานผลแต่ละขั้นสั้น ๆ

1. อ่าน operation ที่มี `operationId: $ARGUMENTS` ใน `docs/api/openapi.yaml`
   ถ้าไม่พบ ให้หยุดและแจ้งผู้ใช้ ห้ามแก้สเปกเอง
2. สรุปสัญญาเป็นตาราง: Method, Path, Parameters, Request Body, Response ทุก Status Code, บทบาทที่ใช้ได้
3. เขียน Test ก่อนใน `apps/api/test/` ให้ครอบคลุม Status Code ทุกตัวในสัญญา แล้วรันให้เห็นว่า "ล้มเหลว"
4. เขียน Zod Schema และ Route ใน `apps/api/src/routes/` ตาม Convention ใน `AGENTS.md`
   - Error ใช้ `HttpError` จาก `src/http/problem.ts`
   - กฎสถานะต้องเรียกจาก `src/domain/status.ts` เท่านั้น
   - Path แบบตายตัว (เช่น `/summary`) ต้องประกาศก่อน Path ที่มีพารามิเตอร์ (`/:id`)
5. รัน `npm run typecheck -w @novadesk/api` และ `npm test -w @novadesk/api` จนผ่าน (แก้ไม่เกิน 2 รอบ ถ้ายังไม่ผ่านให้หยุดและสรุปสาเหตุ)
6. สรุปไฟล์ที่แก้, Test ที่เพิ่ม และตัวอย่าง Request/Response 1 คู่
