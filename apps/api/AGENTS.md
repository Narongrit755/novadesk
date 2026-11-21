# AGENTS.md - apps/api

- Entry point: `src/server.ts` เรียก `createApp()` จาก `src/app.ts` (แยกเพื่อให้ supertest ทดสอบได้)
- Router: หนึ่งไฟล์ต่อหนึ่ง Resource ใน `src/routes/` แล้ว mount ใน `createApp()`
- Test ใหม่วางใน `test/` และ import โค้ดด้วย `../src/<file>.js` (Test เดิมใน `src/*.test.ts` ยังรันอยู่)
- ฐานข้อมูล: Drizzle ORM, Schema อยู่ที่ `src/db/schema.ts`, Migration สร้างด้วย `npm run db:generate -w @novadesk/api` (ทั้งสองอย่างจะเริ่มมีในงาน T05 ตอนนี้มีแค่ `src/db.ts`)
- กฎธุรกิจของสถานะอยู่ที่ `src/domain/status.ts` เท่านั้น ห้ามเขียนเงื่อนไขสถานะซ้ำใน Router (งาน T11)
- รัน Test เฉพาะ API: `npm test -w @novadesk/api`
- `npm run typecheck` ตรวจทั้ง `src/` และ `test/` ส่วน `npm run build` ใช้ `tsconfig.build.json` ซึ่ง build เฉพาะ `src/`
