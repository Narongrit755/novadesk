# ADR-0001: วิธีเก็บประวัติการเปลี่ยนสถานะของคำขอ

- **สถานะ:** Proposed (รอทีมรีวิว)
- **วันที่:** 2026-11-21
- **เกี่ยวข้องกับ:** [requirements ระบบแจ้งงาน](../requirements/service-request.md) (AC-12, AC-13)

## Context

ระบบแจ้งงานมีสถานะ `new → assigned → in_progress → resolved → closed` เปิดใหม่ได้จาก `resolved` กลับไป `in_progress` และปิดจาก `new` ได้ทันทีกรณีแจ้งซ้ำ
Product Owner กำหนดว่า **ทุกการเปลี่ยนสถานะต้องเก็บประวัติ** ได้แก่ ใคร, เมื่อไร, จากอะไรเป็นอะไร และหมายเหตุ แล้วแสดงเป็น Timeline

ข้อจำกัดของทีม:

- ทีมเล็ก ใช้ PostgreSQL 18 กับ Drizzle ORM (`apps/api`) และ TypeScript
- เทสต์ใช้ Vitest + Supertest โดยฉีด dependency เข้า `createApp` (ดู `apps/api/src/app.test.ts`) ส่วน integration test รันกับ Postgres จริงผ่าน `describe.skipIf(!DATABASE_URL)` (ดู `apps/api/src/db.int.test.ts`)
- เรื่องที่ต้องระวังที่สุดคือ agent หลายคนกดเปลี่ยนสถานะคำขอเดียวกันพร้อมกัน ประวัติต้องไม่หาย ไม่ซ้ำ และ "จาก" ต้องเป็นสถานะจริงก่อนเปลี่ยน
- ตัวระบุตัวตนตอนนี้เป็น Mock Auth ผ่าน Header ข้อมูลว่า "ใคร" จึงอยู่ในฝั่งแอป ไม่ใช่ role ของฐานข้อมูล

## Options

### (A) ตาราง `request_events` แยก

แอปเปลี่ยนสถานะใน `service_requests` และ insert แถวลง `request_events` ภายใน transaction เดียวกัน

```ts
await db.transaction(async (tx) => {
  const [updated] = await tx
    .update(serviceRequests)
    .set({ status: to, updatedAt: new Date() })
    .where(and(eq(serviceRequests.id, id), eq(serviceRequests.status, from))) // กันคนอื่นแก้ไปก่อน
    .returning({ id: serviceRequests.id })
  if (!updated) throw new ConflictError() // → 409

  await tx.insert(requestEvents).values({ requestId: id, actorId, fromStatus: from, toStatus: to, note })
})
```

### (B) คอลัมน์ JSONB ในตารางคำขอ

เก็บประวัติเป็น array ใน `service_requests.history` (`jsonb`) แล้วต่อท้ายทุกครั้งที่เปลี่ยนสถานะ

```ts
// แบบที่เขียนตาม ORM ตามปกติ — เสี่ยง lost update (อ่าน → แก้ใน memory → เขียนทับ)
await db.update(serviceRequests).set({ status: to, history: [...current.history, event] })

// แบบที่ถูกต้อง — ต้องต่อ array ใน SQL ด้วย raw expression
await db
  .update(serviceRequests)
  .set({ status: to, history: sql`${serviceRequests.history} || ${JSON.stringify([event])}::jsonb` })
  .where(and(eq(serviceRequests.id, id), eq(serviceRequests.status, from)))
```

### (C) Trigger บันทึก Audit อัตโนมัติ

ใช้ trigger `AFTER UPDATE` บน `service_requests` ที่ insert ลงตาราง audit ทุกครั้งที่ `status` เปลี่ยน แอปต้องส่ง "ใคร" กับ "หมายเหตุ" ผ่าน `set_config(..., true)` ภายใน transaction

```sql
CREATE FUNCTION log_request_status() RETURNS trigger AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO request_audit (request_id, actor_id, from_status, to_status, note)
    VALUES (NEW.id,
            current_setting('app.user_id', true)::int,
            OLD.status, NEW.status,
            current_setting('app.note', true));
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;
```

### ตาราง Trade-off

| เกณฑ์ | (A) ตาราง `request_events` | (B) JSONB ในตารางคำขอ | (C) Trigger Audit |
| --- | --- | --- | --- |
| **Query Timeline ของคำขอเดียว** | ✅ `SELECT … WHERE request_id = $1 ORDER BY created_at, id` ใช้ index `(request_id, created_at)` และ JOIN `staff` เพื่อเอาชื่อผู้ทำได้ตรง ๆ | ✅ ได้มาพร้อมแถวคำขอในการอ่านครั้งเดียว แต่ชื่อผู้ทำต้อง `jsonb_array_elements` แล้ว JOIN หรือเก็บชื่อซ้ำไว้ใน JSON | ✅ เหมือน (A) เพราะผลลัพธ์ก็เป็นตารางเหมือนกัน |
| **Query ข้ามคำขอ** (เช่น "agent X เปลี่ยนอะไรไปบ้าง") | ✅ SQL ธรรมดา ใส่ index เพิ่มได้ | ❌ ต้อง unnest ทุกแถว ทำ index ยาก (ต้องใช้ GIN) | ✅ เหมือน (A) |
| **ความถูกต้องของข้อมูล** | ✅ มี FK ไปที่ `service_requests` และ `staff`, ใช้ enum ของ status ได้ และ `NOT NULL` ได้ตรงตามจริง | ⚠️ DB ไม่ตรวจรูปแบบของ JSON และไม่มี FK ของ `actorId` ส่วน `.$type<>()` ของ Drizzle ตรวจได้แค่ตอน compile | ✅ ตรวจที่ระดับตารางได้เหมือน (A) แต่ `actor_id` จะเป็น `NULL` ถ้าแอปลืม `set_config` |
| **ผู้ใช้พร้อมกัน: ประวัติไม่หาย/ไม่ซ้ำ** | ✅ ถูกต้องเมื่อใช้ `UPDATE … WHERE status = <เดิม>` กับ insert ใน transaction เดียว คนที่สองจะได้ 0 แถว แล้วตอบ `409` และ insert อย่างเดียวจึงไม่มีการแย่ง lock ที่ตาราง events | ⚠️ ถูกต้องก็ต่อเมื่อต่อ array ด้วย `||` ใน SQL ถ้าเขียนแบบอ่าน-แก้-เขียนตามที่ ORM ชวนให้เขียน ประวัติจะหายแบบเงียบ ๆ | ✅ บันทึกครบทุกการ UPDATE และใช้ `OLD.status` ที่ถูกต้องเสมอ แต่ยังต้องมี `WHERE status = <เดิม>` เพื่อบังคับกฎห้ามข้ามขั้น (trigger ไม่ได้ทำส่วนนี้ให้) |
| **กันลืมบันทึก** (มีคนแก้ status ด้วยเส้นทางอื่น) | ⚠️ ขึ้นกับวินัยของทีม ต้องให้ทุกการเปลี่ยนสถานะผ่านฟังก์ชันเดียว | ⚠️ เหมือน (A) | ✅ จุดแข็งที่สุด: แม้แก้ด้วย SQL ตรง ๆ ก็ยังถูกบันทึก |
| **ความง่ายในการทดสอบ** | ✅ logic อยู่ใน TypeScript ทั้งหมด unit test ใช้ fake repository ได้ และ integration test (รวมเทสต์ยิงพร้อมกัน) เขียนตรง ๆ | ⚠️ unit test ง่าย แต่ต้องมี integration test เฉพาะเพื่อจับ lost update และต้อง validate JSON ตอนอ่าน (เช่นด้วย Zod) | ❌ logic อยู่ใน PL/pgSQL ทดสอบได้กับ Postgres จริงเท่านั้น unit test กับ fake repo จะไม่เห็นประวัติเลย และ debug ยากกว่า |
| **เข้ากับ Drizzle** | ✅ ประกาศ schema, relations และ migration ได้ครบด้วย `drizzle-kit generate` | ⚠️ ประกาศคอลัมน์ได้ แต่ append ต้องใช้ `sql` แบบ raw | ❌ Drizzle ไม่จัดการ trigger/function ต้องเขียน custom migration (`drizzle-kit generate --custom`) และ drizzle-kit ตรวจไม่เจอถ้า trigger ไม่ตรงกับ schema |
| **ภาระทีมเล็ก** | ต่ำ | ต่ำตอนเริ่ม แต่สูงขึ้นเมื่อต้องเปลี่ยนรูปแบบข้อมูลหรือต้อง query ข้ามคำขอ | สูง ต้องมีคนเข้าใจ PL/pgSQL และ session setting |

## Decision

เลือก **(A) ตาราง `request_events` แยก** โดยเขียนในแอปภายใน transaction เดียวกับการเปลี่ยนสถานะ

เหตุผล:

1. **ถูกต้องเมื่อมีผู้ใช้พร้อมกันด้วยกลไกที่เข้าใจง่าย** ใช้ conditional update (`WHERE status = <เดิม>`) ร่วมกับ insert ใน transaction เดียว ภายใต้ READ COMMITTED ของ Postgres คนที่สองจะรอ row lock แล้วประเมิน `WHERE` ใหม่กับข้อมูลล่าสุด ได้ 0 แถวและตอบ `409` จึงไม่มีประวัติหายหรือซ้ำ และ "จากสถานะ" ตรงกับความจริงเสมอ
2. **Query Timeline ตรงไปตรงมา** ใช้ SQL กับ index ปกติ ใช้ FK และ enum ได้ และรองรับ query ข้ามคำขอในอนาคตโดยไม่ต้องเปลี่ยนโครงสร้าง
3. **ทดสอบง่ายด้วยเครื่องมือที่ทีมใช้อยู่** กฎทั้งหมดอยู่ใน TypeScript ใช้ dependency injection แบบเดียวกับ `createApp` และ integration test แบบเดียวกับ `db.int.test.ts`
4. **Drizzle จัดการได้ครบ** ทั้ง schema, migration และ type ไม่มีโค้ดในฐานข้อมูลที่หลุดจากการควบคุมของ ORM

ที่ไม่เลือก (B) เพราะความถูกต้องขึ้นกับการจำว่าต้องใช้ raw SQL ทุกครั้ง ถ้าพลาดจะเสียข้อมูลแบบเงียบ ๆ และ DB ไม่ตรวจรูปแบบ JSON ให้
ที่ไม่เลือก (C) เพราะจุดแข็งเรื่องกันลืมบันทึกยังไม่คุ้มกับต้นทุนตอนนี้ ระบบมีเส้นทางเขียนสถานะเส้นทางเดียว แต่ trigger ทำให้ทดสอบยาก อยู่นอก Drizzle และต้องส่งข้อมูลผู้ใช้ผ่าน session setting

### กติกาที่ต้องทำตาม

- ต้องเปลี่ยนสถานะผ่านฟังก์ชันเดียวใน repository/service (เช่น `changeStatus`) ห้ามมีโค้ดส่วนอื่น `UPDATE service_requests SET status` ตรง ๆ
- `request_events` เป็นแบบ **append-only** แอปห้าม update หรือ delete
- ตาราง `request_events` มีคอลัมน์: `id` (uuid, `defaultRandom`), `request_id` FK, `actor_id` FK, `from_status` (nullable เผื่อต้องบันทึกเหตุการณ์สร้างคำขอ ซึ่งยังเป็น Open Question ข้อ 14), `to_status`, `note` (nullable ส่วนกรณีที่บังคับใส่ให้ตรวจที่ service ตาม Open Question ข้อ 3), `created_at` และมี index ที่ `(request_id, created_at)`
- `created_at` ของ `request_events` ใช้ default `clock_timestamp()` ไม่ใช่ `now()` เพราะ `now()` คืนเวลาเริ่ม transaction และอาจซ้ำกันได้ เรียง Timeline ด้วย `created_at` แล้วใช้ `id` เป็นตัวตัดสินสุดท้ายเพื่อให้ผลคงที่เท่านั้น (id เป็น uuid ซึ่งไม่ได้เรียงตามเวลา)
- integration test ต้องมีเคสยิงเปลี่ยนสถานะพร้อมกัน (`Promise.all`) แล้วสำเร็จแค่ครั้งเดียว อีกครั้งได้ `409` และมี event เพิ่มแค่ 1 แถว

## Consequences

**ข้อดี**

- Timeline, การตรวจสอบย้อนหลัง และรายงานในอนาคต (ซึ่งตอนนี้อยู่นอกขอบเขต) ใช้ตารางเดียวกันได้เลย
- ทีมทั้งหมดอ่านและแก้ logic ได้ เพราะอยู่ใน TypeScript ที่เดียว
- ไม่มีการแย่ง lock เพิ่ม เพราะ events เป็น insert อย่างเดียว ส่วน lock จะเกิดเฉพาะที่แถวของ `service_requests` ซึ่งต้องเกิดอยู่แล้ว

**ข้อเสียและวิธีรับมือ**

- **ถ้ามีคนแก้สถานะด้วยเส้นทางอื่น ประวัติจะหาย** รับมือด้วยกติกาข้างบน, code review และเทสต์ที่ตรวจว่าทุก endpoint ที่เปลี่ยนสถานะสร้าง event
- **ต้อง JOIN เพื่อแสดง Timeline** ไม่ใช่ปัญหาที่ขนาดข้อมูลระดับนี้ และมี index รองรับแล้ว
- **ประวัติปลอดภัยเท่ากับสิทธิ์ของ DB user ที่แอปใช้** ถ้าต้องการกันการแก้ไขระดับฐานข้อมูลในอนาคต ค่อย `REVOKE UPDATE, DELETE` บน `request_events` จาก role ของแอป

**เมื่อไรควรกลับมาทบทวน**

- ถ้ามีเส้นทางเขียนสถานะเพิ่ม เช่น สคริปต์ admin, service อื่น หรือการ import ข้อมูล ให้พิจารณาเพิ่ม (C) เป็นตาข่ายนิรภัยคู่กับ (A) เช่น trigger ที่ตรวจว่าทุกการเปลี่ยน status มี event คู่กันใน transaction เดียว
- ถ้า PO ตอบ Open Question ข้อ 4 (การมอบหมายซ้ำ) ว่าต้องแสดงใน Timeline ด้วย ให้เพิ่มคอลัมน์ `type` (เช่น `status_changed`, `assigned`) และ `assignee_id` ลงใน `request_events` โดยไม่ต้องเปลี่ยนวิธีที่ตัดสินใจไว้
