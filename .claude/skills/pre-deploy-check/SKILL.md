---
name: pre-deploy-check
description: ตรวจความพร้อมก่อน Deploy NovaDesk แบบ Production-like ด้วย Podman ใช้เมื่อผู้ใช้สั่งตรวจก่อน Deploy เท่านั้น
disable-model-invocation: true
---

# Pre-deploy Check ของ NovaDesk

ทำทีละข้อและรายงานผลเป็นตาราง: ข้อ | ผล (ผ่าน/ไม่ผ่าน) | หลักฐาน (คำสั่งและผลลัพธ์ย่อ)
ถ้าข้อใดไม่ผ่าน ให้หยุดที่ข้อนั้นและเสนอวิธีแก้ ห้ามแก้เองและห้าม Deploy

1. `git status` ต้องสะอาด และ Branch ปัจจุบันต้องเป็น `main`, Branch `release/*` หรือ Tag ที่จะปล่อย
2. `npm run lint`, `npm run typecheck`, `npm test` ต้องผ่าน
3. ตรวจว่าตัวแปรทุกตัวใน `.env.example` มีชื่ออยู่ใน `.env.prod` (เปรียบเทียบเฉพาะชื่อตัวแปร ห้ามแสดงค่า)
4. ตรวจว่า `.env.prod` อยู่ใน `.gitignore` และไม่เคยถูก Commit (`git log --all -- .env.prod` ต้องว่าง)
5. แสดงรายการไฟล์ใน `apps/api/drizzle/` ที่เพิ่มขึ้นตั้งแต่ Tag ล่าสุด และสรุปว่ามีคำสั่งที่ทำข้อมูลหายหรือไม่ (DROP, TRUNCATE, ALTER ... TYPE)
6. Build Image ทั้งสองตัวด้วย Podman และรายงานขนาด Image
7. สรุปความเสี่ยงที่เหลือ และขั้นตอน Rollback (Image Tag ก่อนหน้า)
