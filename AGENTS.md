# AGENTS.md - NovaDesk

ระบบแจ้งและติดตามคำขอบริการภายในองค์กร (ข้อมูลจำลองทั้งหมด)
Monorepo แบบ npm workspaces: `apps/web` (Next.js 16) และ `apps/api` (Express 5 + Drizzle + PostgreSQL 18)

## Commands (รันจากรากโปรเจกต์)

- ติดตั้ง: `npm install`
- ฐานข้อมูล: `npm run db:up` (Podman) และ `npm run db:down`
- API: `npm run dev:api` (http://localhost:4000)
- Web: `npm run dev:web` (http://localhost:3000)
- ตรวจก่อนส่งงาน: `npm run typecheck` และ `npm test` และ `npm run lint`
- ตรวจสเปก API: `npx @redocly/cli@2 lint docs/api/openapi.yaml` (ยอมรับ warning `no-server-example.com` ได้)
- ตรวจ DESIGN.md: `npx -p @google/design.md@0.4.0 designmd lint DESIGN.md` (ใช้ bin ชื่อ `designmd` เพราะบน Windows ถ้าเรียก `npx @google/design.md` จะ exit 1 โดยไม่แสดงอะไร)
- E2E: `npm run test:e2e -w @novadesk/web` ถ้าพอร์ต 3000 หรือ 4000 ถูกใช้อยู่ (เช่น Production-like หรือ dev server เก่า) ให้เปิด API และ Web ที่พอร์ตอื่นแล้วรันด้วย `E2E_BASE_URL=http://localhost:<พอร์ตเว็บ>` เพื่อไม่ให้ทดสอบกับโค้ดเก่า
- Windows: รันคำสั่งจาก path ที่ drive letter เป็นตัวใหญ่ (`C:\...`) ถ้าเป็น `c:\...` vitest จะ error ว่า "failed to find the current suite"

## Project structure

- `docs/requirements/` ความต้องการของฟีเจอร์ (อ่านก่อนเริ่มงานฟีเจอร์)
- `docs/api/openapi.yaml` สัญญา API (Source of Truth) ถ้าโค้ดหรือ `docs/tasks/` ขัดกับสเปก ให้ยึดสเปก
- `docs/decisions/` ADR การตัดสินใจทางเทคนิค ห้ามขัดแย้งโดยไม่ถาม
- `docs/tasks/` รายการงาน T01–T22 (ตรงกับ GitHub Issues)
- `DESIGN.md` Design System ของหน้าจอ (Token สี, Typography, Component และ Do's and Don'ts)
- `apps/api/src/routes/` Router แยกตาม Resource
- `apps/api/test/` Test ของ API (Vitest + supertest)

## Conventions

- TypeScript และ JavaScript: ไม่ใช้ semicolon, ใช้ single quote (Prettier บังคับ)
- Backend เป็น ESM: Relative Import ต้องลงท้าย `.js` เช่น `./db/client.js`
- Response รายการอยู่ในรูป `{ "data": [...], "meta": {...} }`
- Error ทุกชนิดตอบเป็น RFC 9457 Problem Details (`application/problem+json`) ยกเว้น `/health*` ที่คงรูปแบบเดิม
- ตรวจ Input ทุก Endpoint ด้วย Zod ก่อนเข้าถึงฐานข้อมูล
- ค้นหาข้อความใช้ `ilike` ของ Drizzle (ส่งค่าเป็น parameter) และ escape `\ % _` ก่อนครอบด้วย `%` ห้ามต่อ SQL เองด้วย `sql.raw` หรือ template string (ดู `escapeLike` ใน `apps/api/src/routes/requests.ts`)
- Migration ที่ต้องเปิด Extension ของ PostgreSQL ให้สร้างไฟล์เปล่าด้วย `npm run db:generate -w @novadesk/api -- --custom --name <ชื่อ>` แล้วให้คนเขียน SQL เอง (Hook กันไม่ให้ Agent แก้ `apps/api/drizzle/*.sql`)
- ข้อความที่ผู้ใช้เห็นเป็นภาษาไทย ชื่อตัวแปร ฟิลด์ และ Commit Message เป็นภาษาอังกฤษ
- Commit Message ใช้รูปแบบ Conventional Commits เช่น `feat(api): add staff endpoint`

## Boundaries

- ✅ Always: ทำตามสเปกใน `docs/api/openapi.yaml`, อ่าน `DESIGN.md` ก่อนสร้างหรือแก้หน้าจอ, เขียน Test คู่กับโค้ด, รัน typecheck และ test ก่อนบอกว่าเสร็จ
- ⚠️ Ask first: ติดตั้ง Package ใหม่, เปลี่ยน Schema ฐานข้อมูล, แก้สเปก API, แก้ไฟล์ใน `.claude/`
- 🚫 Never: อ่านหรือแก้ `.env`, แก้ Migration ที่สร้างแล้ว, Commit ความลับ, ใช้ `git push --force`

## Definition of Done

1. ผ่าน `npm run typecheck`, `npm test` และ `npm run lint`
2. สรุปให้ผู้ใช้ว่าแก้ไฟล์ใด เพราะอะไร และตรวจผลด้วยคำสั่งใด
3. ระบุสิ่งที่ยังไม่ได้ทำหรือข้อสงสัยอย่างตรงไปตรงมา
