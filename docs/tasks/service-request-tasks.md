# Tasks: แจ้งคำขอ มอบหมายงาน และติดตามสถานะ

แตกงานจาก [requirements](../requirements/service-request.md) และ [ADR-0001](../decisions/ADR-0001-status-history.md)

- **ลำดับ:** งานสัญญา (T01–T04) ต้องเสร็จก่อน งาน db/api/web อ้างอิงจากสัญญาเหล่านี้ และฝั่ง web เริ่มได้ทันทีที่ API spec กับ DESIGN.md อนุมัติแล้ว ไม่ต้องรอ API เสร็จ
- **ขนาด:** S = ไม่เกินครึ่งวัน, M = ประมาณ 1 วัน ไม่มีงานไหนใหญ่กว่า M
- **ผู้ทำ:** `agent-ready` = สัญญาและเกณฑ์ชัดพอให้ AI agent ทำได้เลย, `human-led` = ต้องให้คนตัดสินใจหรือนำ (เหตุผลอยู่ในคอลัมน์ผู้ทำ) ส่วนที่เขียนในวงเล็บคือจุดที่ต้องให้คนตรวจ
- คำสั่งทั้งหมดรันจาก root ของ repo ส่วนงานที่ใช้ฐานข้อมูลต้อง `npm run db:up` ก่อน

## งานสัญญา (ต้องทำก่อน)

| ID  | ชื่องาน | ประเภท | ขึ้นกับ | ผู้ทำ | เกณฑ์ยอมรับ | คำสั่งตรวจผล | ขนาด |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T01 | PO ตอบ Open Questions ที่บล็อกงาน (ข้อ 1, 2, 3, 4, 6, 7, 13, 14, 15, 17, 18) | spec | — | `human-led` — เป็นการตัดสินใจทางธุรกิจของ PO ซึ่ง agent ห้ามเดา | ทุกข้อที่ระบุมีคำตอบบันทึกไว้ใน `service-request.md` และย้ายจาก Open Questions ไปเป็นข้อกำหนดหรือ AC | `npx prettier --check docs` แล้วให้ PO รีวิวไฟล์ | S |
| T02 | State Machine spec: `docs/specs/state-machine.md` | spec | T01 | `human-led` — เป็นกฎธุรกิจ (agent ร่าง คนอนุมัติ) | ตาราง transition ครบทุกคู่ 5×5 สถานะ (อนุญาต/ไม่อนุญาต, ทำผ่าน assign หรือ status, บังคับหมายเหตุหรือไม่) ตรงกับ Status Flow ใน requirements และระบุว่ากรณีไม่อนุญาตตอบ `409` | `npx prettier --check docs/specs` แล้วให้ PO อนุมัติ | S |
| T03 | สเปก OpenAPI ของฟีเจอร์: `docs/api/openapi.yaml` | spec | T01, T02 | `human-led` — เป็นสัญญาระหว่าง web กับ api และต้องเลือกรูปแบบ Mock Auth Header (OQ 13) ถ้าเปลี่ยนทีหลังต้องแก้ทั้งสองฝั่ง (agent ร่าง คนอนุมัติ) | มีทุก endpoint (`GET/POST /api/v1/requests`, `GET /api/v1/requests/{id}`, `GET /api/v1/requests/{id}/events`, `PATCH /api/v1/requests/{id}/assign`, `PATCH /api/v1/requests/{id}/status`, `GET /api/v1/staff`) พร้อม schema และ status code ตาม AC (`201/200/400/401/403/404/409`), Mock Auth ผ่าน Header `x-user-email` และ `x-user-role` | `npx @redocly/cli@2 lint docs/api/openapi.yaml` | M |
| T04 | `DESIGN.md`: หน้าจอ, ลำดับการใช้งาน, Component ที่ใช้ร่วม, คำแปลภาษาไทยของ enum | spec | T01 | `human-led` — การออกแบบ UX และถ้อยคำภาษาไทยบนหน้าจอต้องให้คนตัดสินและรับผิดชอบ | มีคำอธิบายหรือ wireframe ของ 3 หน้า (แจ้งคำขอ, รายการ, รายละเอียด + Timeline), สเปก Component ที่ใช้ร่วม (`StatusBadge`, `PriorityBadge`, `Timeline`, `FormError`) และตารางคำแปลครบทุกค่าของ status/category/priority/role | `npx prettier --check DESIGN.md` แล้วให้ทีมรีวิว | M |

## ฐานข้อมูล

| ID  | ชื่องาน | ประเภท | ขึ้นกับ | ผู้ทำ | เกณฑ์ยอมรับ | คำสั่งตรวจผล | ขนาด |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T05 | Schema และ Migration: `staff`, `service_requests`, `request_events` | db | T02, T03 | `agent-ready` (คนรีวิว SQL ของ migration ก่อน merge) | ใช้ enum ของ role/category/priority/status, `priority` ค่าเริ่มต้น `medium`, `status` ค่าเริ่มต้น `new`, CHECK ความยาว title (5–150)/description (10–5000), `request_events` มี FK และ index `(request_id, created_at)` ตาม ADR-0001 | `npm run db:migrate && npm run typecheck` | M |
| T06 | Seed ข้อมูล `staff` ตัวอย่าง (requester 2, agent 2) แบบรันซ้ำได้ | db | T05 | `agent-ready` | รัน 2 ครั้งแล้วไม่มีข้อมูลซ้ำ | `npm run db:seed && npm run db:seed` | S |

## API

| ID  | ชื่องาน | ประเภท | ขึ้นกับ | ผู้ทำ | เกณฑ์ยอมรับ | คำสั่งตรวจผล | ขนาด |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T07 | Error middleware + Mock Auth middleware + ตัวตรวจบทบาท | api | T03 | `agent-ready` | Header ตาม T03, ไม่มีหรือผิดได้ `401`, บทบาทไม่พอได้ `403`, `ZodError` แปลงเป็น `400` และ `500` ไม่ส่งรายละเอียด error ออกไป | `npm test -w @novadesk/api -- auth` | S |
| T08 | API: สร้างคำขอ `POST /api/v1/requests` | api | T05, T07 | `agent-ready` | AC-01 (`201`, `new`, `medium`), AC-02 และ AC-03 (`400` และไม่มีแถวถูกบันทึก) | `npm test -w @novadesk/api -- requests.create` | M |
| T09 | API: ดูและรายการคำขอ `GET /api/v1/requests/{id}`, `GET /api/v1/requests` | api | T08 | `agent-ready` | รายการมีตัวกรองสถานะ, สิทธิ์การมองเห็นตามคำตอบ OQ 1 และตอบ `404` เมื่อไม่พบหรือไม่มีสิทธิ์ | `npm test -w @novadesk/api -- requests.read` | M |
| T10 | API: มอบหมายคำขอ `PATCH /api/v1/requests/{id}/assign` | api | T08 | `agent-ready` | AC-04 และ AC-05 (`200`), AC-06 (`409`), AC-07 (`403`) และ update + insert `request_events` ใน transaction เดียว | `npm test -w @novadesk/api -- requests.assign` | M |
| T11 | API: โมดูล State Machine (ฟังก์ชันล้วน) | api | T02 | `agent-ready` (implement ตามสเปกที่อนุมัติแล้วใน T02) | `canChangeStatus`, `canAssign`, `allowedNextStatuses` และ unit test วนทุกคู่สถานะตรงกับ T02 100% (AC-06, AC-08–11) | `npm test -w @novadesk/api -- state-machine` | S |
| T12 | API: เปลี่ยนสถานะ `PATCH /api/v1/requests/{id}/status` + บันทึก `request_events` | api | T08, T11 | `agent-ready` | AC-07–AC-12 ใช้ `UPDATE … WHERE status = <เดิม>` ถ้าได้ 0 แถวตอบ `409` ตาม ADR-0001 | `npm test -w @novadesk/api -- requests.status` | M |
| T13 | API: Timeline ของคำขอ `GET /api/v1/requests/{id}/events` | api | T09, T12 | `agent-ready` | AC-13 (`200` และ Timeline ครบทุกการเปลี่ยนสถานะ มีชื่อผู้ทำ เรียงตาม `created_at, id` และทิศทางตาม OQ 14) | `npm test -w @novadesk/api -- requests.events` | S |

## Web

| ID  | ชื่องาน | ประเภท | ขึ้นกับ | ผู้ทำ | เกณฑ์ยอมรับ | คำสั่งตรวจผล | ขนาด |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T14 | โครงหน้าเว็บ + Component ที่ใช้ร่วม: layout ภาษาไทย, ไฟล์คำแปล, ตัวสลับผู้ใช้ (Mock Auth), API client ฝั่ง server | web | T03, T04 | `agent-ready` | `lang="th"`, Component และคำแปลตรงกับ DESIGN.md, สลับผู้ใช้แล้ว API ได้รับ Header ตาม T03 | `npm run lint -w @novadesk/web && npm run build -w @novadesk/web` | M |
| T15 | Web: หน้ารายการคำขอพร้อมตัวกรองสถานะ | web | T03, T14 | `agent-ready` | แสดง badge สถานะ/ความสำคัญตาม DESIGN.md และกรองตามสถานะได้ผ่าน query string | `npm run lint -w @novadesk/web && npm run build -w @novadesk/web` | S |
| T16 | Web: หน้าแจ้งคำขอพร้อมแสดง Error จาก API | web | T03, T14 | `agent-ready` | ฟอร์มตรวจความยาวตามสเปก, แสดง error `400` จาก API ตามรูปแบบใน T03 และสร้างสำเร็จแล้วไปหน้ารายละเอียด | `npm run lint -w @novadesk/web && npm run build -w @novadesk/web` | M |
| T17 | Web: หน้ารายละเอียด + Timeline | web | T03, T14 | `agent-ready` | แสดงสถานะปัจจุบันและ Timeline (ใคร, เมื่อไร, จาก→เป็น, หมายเหตุ) ตาม AC-13 | `npm run lint -w @novadesk/web && npm run build -w @novadesk/web` | S |
| T18 | Web: แผงสำหรับ agent มอบหมายงานและเปลี่ยนสถานะ | web | T17 | `agent-ready` | แสดงเฉพาะ agent และเฉพาะปุ่มของ transition ที่ทำได้ และแสดงข้อความเมื่อได้ `409` หรือ `403` | `npm run lint -w @novadesk/web && npm run build -w @novadesk/web` | M |

## ทดสอบ

| ID  | ชื่องาน | ประเภท | ขึ้นกับ | ผู้ทำ | เกณฑ์ยอมรับ | คำสั่งตรวจผล | ขนาด |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T19 | Integration test ของ API กับ PostgreSQL จริง รวมเคสเปลี่ยนสถานะพร้อมกัน | test | T08–T13 | `agent-ready` (คนตรวจคุณภาพเทสต์ว่าครอบคลุม AC จริง ไม่ใช่แค่ให้ผ่าน) | ครบทุก endpoint และมีเคส `Promise.all` 2 ครั้งกับคำขอเดียวกันที่ได้ `200` 1 ครั้ง, `409` 1 ครั้ง และ `request_events` เพิ่ม 1 แถว | `npm run db:up && npm test -w @novadesk/api -- int` | M |
| T20 | Contract test: response ของ API ตรงกับ `openapi.yaml` | test | T03, T08–T13 | `agent-ready` (คนตรวจคุณภาพเทสต์) | ทุก endpoint ใน T03 มีเทสต์ที่ตรวจ status code และ schema ของ response | `npm test -w @novadesk/api -- contract` | M |
| T21 | E2E เส้นทางหลักด้วย Playwright | test | T15–T18, T08–T13 | `agent-ready` | requester แจ้งคำขอ → agent มอบหมาย → เริ่มทำ → แก้ไขแล้ว → requester เห็นสถานะและ Timeline ครบ และมีเคส requester ไม่เห็นปุ่มของ agent | `npx playwright test` (ต้องเพิ่ม Playwright เป็น devDependency ในงานนี้) | M |
| T22 | UAT: ทดสอบการยอมรับตาม AC-01 ถึง AC-14 กับ PO | test | T19–T21 | `human-led` — PO ต้องยืนยันเองว่าระบบตรงกับความต้องการ และ AC-14 (ภาษาบนหน้าจอ) ต้องตรวจด้วยสายตา | ทุก AC ผ่าน และบันทึกผลไว้ใน issue | `npm run typecheck && npm run lint && npm test` แล้วไล่ทดสอบ AC ด้วยมือ | S |

## Capstone: ค้นหาคำขอจากหัวข้อ (AC-15 ถึง AC-19)

| ID  | ชื่องาน | ประเภท | ขึ้นกับ | ผู้ทำ | เกณฑ์ยอมรับ | คำสั่งตรวจผล | ขนาด |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T23 | สัญญาและ Migration ของการค้นหา: พารามิเตอร์ `q` ใน `listRequests` และ Index แบบ trigram บน `service_requests.title` | spec, db | T03, T05 | `human-led` — สเปก API เป็นสัญญาระหว่าง web กับ api และ SQL ที่เปิด Extension `pg_trgm` เปลี่ยนฐานข้อมูลทุกสภาพแวดล้อม จึงให้คนเขียนเอง (agent สร้างไฟล์เปล่าและ Index ผ่าน drizzle-kit) | Redocly lint ผ่าน, `q` มี minLength 1 maxLength 100 และ Migration รันบน DB dev, test และ Production-like ได้ | `npx @redocly/cli@2 lint docs/api/openapi.yaml && npm run db:migrate -w @novadesk/api` | S |
| T24 | API: ค้นหาด้วย `q` ใน `GET /api/v1/requests` + Integration Test | api, test | T23 | `agent-ready` (คนตรวจว่าใช้ `ilike` ที่ส่งค่าเป็น parameter และ escape `% _ \`) | AC-15, AC-16 (ฝั่ง API), AC-17 และ AC-18 | `npm test -w @novadesk/api -- requests.search` | S |
| T25 | Web: ช่องค้นหาในหน้ารายการ + E2E 1 Scenario | web, test | T24 | `agent-ready` (คนตรวจถ้อยคำภาษาไทยและความสอดคล้องกับ DESIGN.md) | AC-16 (ฝั่งหน้าเว็บ) และ AC-19 | `npm run test:e2e -w @novadesk/web -- request-search` | S |

## ลำดับการทำ (ทำพร้อมกันได้ภายในกลุ่มเดียวกัน)

1. T01
2. T02, T04
3. T03, T11
4. T05, T07, T14
5. T06, T08, T15, T16, T17
6. T09, T10, T12, T18
7. T13
8. T19, T20, T21
9. T22
10. T23 → T24 → T25 (Capstone)

## เทียบกับรายการอ้างอิงของหลักสูตร

| อ้างอิง | ในตารางนี้ | หมายเหตุ |
| --- | --- | --- |
| T01 สเปก OpenAPI | T03 | เพิ่ม T01 (PO ตอบ Open Questions) และ T02 (State Machine spec) ไว้ก่อน เพราะ OpenAPI ต้องใช้คำตอบเหล่านี้ |
| T02 DESIGN.md และ Component ที่ใช้ร่วม | T04 (สเปก) + T14 (implement) | |
| T03 Schema และ Migration | T05 | |
| T04 API สร้าง/ดู/รายการคำขอ | T08 + T09 | แยกเป็น 2 งานเพื่อไม่ให้เกิน M |
| T05 API มอบหมายคำขอ | T10 | |
| T06 API State Machine และเปลี่ยนสถานะ (human-led) | T02 (human-led) + T11 + T12 | แยกส่วนที่ต้องให้คนตัดสินใจ (กฎ) ออกจากส่วนที่ agent implement ตามกฎที่อนุมัติแล้ว |
| T07 API Timeline | T13 | |
| T08 Web รายการคำขอ | T15 | |
| T09 Web แจ้งคำขอ | T16 | |
| T10 Web รายละเอียด มอบหมาย Timeline | T17 + T18 | แยกเพื่อไม่ให้เกิน M |
| T11 Test Unit และ Integration | unit test อยู่ในแต่ละงาน API + T19 + T20 | |
| T12 Test E2E Playwright | T21 | |
| — | T06 seed, T07 auth middleware, T22 UAT | งานเพิ่มที่จำเป็นต่อการทดสอบและการส่งมอบ ไม่ใช่ฟีเจอร์ใหม่ |
