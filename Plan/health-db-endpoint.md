# แผน: เพิ่ม `GET /health/db` ใน apps/api

## Context
ตอนนี้ API มีแค่ `GET /health` ซึ่งบอกได้แค่ว่า process ยังทำงานอยู่ แต่ไม่ได้บอกว่าต่อ PostgreSQL ได้หรือไม่
งานนี้จะเพิ่ม endpoint ที่ตรวจการเชื่อมต่อ DB จริง เพื่อให้ใช้ทั้งตอน dev และทำ readiness probe ภายหลัง
ตอนนี้โค้ดยังไม่มีส่วนเชื่อมต่อ DB เลย ไม่มี Pool และไม่มีการอ่าน `DATABASE_URL`
และ [server.ts](apps/api/src/server.ts) เรียก `app.listen()` ตอน import ไฟล์ ทำให้ยังเทสต์ด้วย Supertest ไม่ได้

## โครงสร้าง Repository (สรุป)

| โฟลเดอร์ | เทคโนโลยี | คำสั่งรัน (จาก root) |
|---|---|---|
| `/` | npm workspaces, Prettier 3 | `npm install`, `npm run lint`, `npm run format`, `npm run typecheck`, `npm test` |
| `compose.yaml` | PostgreSQL 18 ผ่าน Podman compose (พอร์ต 5432 มี healthcheck) | `npm run db:up` / `npm run db:down` |
| `apps/api` | Node + TS (ESM/NodeNext), Express 5, pg, Drizzle (ยังไม่ได้ใช้), Zod 4, Vitest + Supertest, tsx | `npm run dev:api`, `npm run build -w @novadesk/api`, `npm run start -w @novadesk/api`, `npm test -w @novadesk/api` |
| `apps/web` | Next.js 16.4 (App Router), React 19.3, Tailwind 4, ESLint 9 | `npm run dev:web`, `npm run build -w @novadesk/web`, `npm run lint -w @novadesk/web` |
| `.env` / `.env.example` | `POSTGRES_*`, `DATABASE_URL`, `API_PORT`, `API_BASE_URL` | API โหลดค่าเองผ่าน `--env-file-if-exists=../../.env` |

## พฤติกรรมของ endpoint
- ต่อ DB ได้ → `200 {"status":"ok","db":"up","latencyMs":<n>}`
- ต่อไม่ได้หรือ timeout → `503 {"status":"error","db":"down"}` และไม่ส่งรายละเอียด error กลับไปหา client (log ไว้ฝั่ง server ด้วย `console.error`)
- ใช้คำสั่ง `SELECT 1` และตั้ง `connectionTimeoutMillis` ไว้ประมาณ 2000 เพื่อไม่ให้ health check ค้างเวลา DB ล่ม

## ไฟล์ที่จะแก้หรือสร้าง (`apps/api/src/`)
1. **`env.ts` (ใหม่):** ใช้ Zod (มีอยู่ใน dependencies แล้ว) ตรวจ `DATABASE_URL` (`z.string().url()`) และ `API_PORT` (`z.coerce.number().default(4000)`) แล้ว export `env`
2. **`db.ts` (ใหม่):** สร้าง `new pg.Pool({ connectionString: env.DATABASE_URL, connectionTimeoutMillis: 2000 })`
   - export `pool` และ `checkDb(): Promise<{ latencyMs: number }>` ที่รัน `pool.query('SELECT 1')` และ throw ถ้าล้มเหลว
   - ต้องเพิ่ม `pool.on('error', …)` เพื่อกันไม่ให้ process crash เวลา idle client หลุด
3. **`app.ts` (ใหม่):** `createApp(deps: { checkDb: () => Promise<{ latencyMs: number }> })` คืนค่า Express app ที่มี `/health` เดิมและ `/health/db` ใหม่
   - รับ `checkDb` เข้ามาเป็น dependency เพื่อให้เทสต์ใส่ตัวปลอมได้
   - ไม่ import `db.ts` ในไฟล์นี้ เพื่อให้ unit test ไม่ต้องมี `DATABASE_URL`
4. **[server.ts](apps/api/src/server.ts) (แก้):** import `env`, `checkDb`, `pool` แล้วเรียก `createApp({ checkDb }).listen(env.API_PORT)` และเพิ่มการ `pool.end()` ตอนได้รับ SIGINT/SIGTERM
5. **`app.test.ts` (ใหม่):** Unit test ด้วย Supertest ไม่ต้องใช้ DB จริง
6. **`db.int.test.ts` (ใหม่):** Integration test เรียก `checkDb()` กับ Postgres จริง ใช้ `describe.skipIf(!process.env.DATABASE_URL)`
   - ต้องเพิ่ม **`apps/api/vitest.config.ts`** เพื่อโหลด `../../.env` (ใช้ `loadEnv` ของ Vite หรือ `process.loadEnvFile` ที่มีใน Node)

ไม่ต้องติดตั้ง dependency ใหม่ เพราะ `pg`, `@types/pg`, `zod`, `supertest` และ `vitest` มีอยู่ใน [apps/api/package.json](apps/api/package.json) แล้ว

## Verification
1. **Unit:** `npm test -w @novadesk/api`
   - ให้ `checkDb` คืนค่า ok → ต้องได้ 200 และ `db:"up"`
   - ให้ `checkDb` throw → ต้องได้ 503 `db:"down"` และใน body ต้องไม่มีข้อความ error
   - `/health` เดิมต้องยังได้ 200
2. **Integration:** `npm run db:up` แล้วรัน `npm test -w @novadesk/api` ต้องผ่าน `db.int.test.ts`
3. **ทดสอบด้วยมือ (end-to-end):**
   - `npm run db:up`, `npm run dev:api`, `curl.exe -i http://localhost:4000/health/db` → ต้องได้ 200
   - `podman stop novadesk-db` แล้วเรียกซ้ำ → ต้องได้ 503 ภายในประมาณ 2 วินาที
   - `podman start novadesk-db` แล้วเรียกซ้ำ → ต้องกลับมาเป็น 200 โดยไม่ต้องรีสตาร์ท API
4. **คุณภาพโค้ด:** `npm run typecheck` และ `npm run lint` (ซึ่งรวม `prettier --check`) ต้องผ่าน
