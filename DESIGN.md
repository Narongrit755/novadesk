---
version: alpha
name: NovaDesk
description: Design system ของระบบแจ้งและติดตามคำขอบริการภายในองค์กร
colors:
  primary: "#1D4ED8"
  primary-hover: "#1E40AF"
  neutral: "#F8FAFC"
  surface: "#FFFFFF"
  border: "#E2E8F0"
  text: "#0F172A"
  text-muted: "#64748B"
  danger: "#B91C1C"
  status-new-bg: "#E0F2FE"
  status-new-text: "#075985"
  status-assigned-bg: "#EDE9FE"
  status-assigned-text: "#5B21B6"
  status-in-progress-bg: "#FEF3C7"
  status-in-progress-text: "#92400E"
  status-resolved-bg: "#D1FAE5"
  status-resolved-text: "#065F46"
  status-closed-bg: "#E2E8F0"
  status-closed-text: "#334155"
typography:
  heading-lg:
    fontFamily: system-ui
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.3
  body-md:
    fontFamily: system-ui
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
  body-sm:
    fontFamily: system-ui
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  label-sm:
    fontFamily: system-ui
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.4
rounded:
  sm: 4px
  md: 6px
  lg: 8px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
components:
  page:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.text}"
    typography: "{typography.body-md}"
  divider:
    backgroundColor: "{colors.border}"
    height: 1px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm}"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.surface}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm}"
  status-badge:
    rounded: "{rounded.full}"
    padding: "{spacing.xs}"
    typography: "{typography.label-sm}"
  status-badge-new:
    backgroundColor: "{colors.status-new-bg}"
    textColor: "{colors.status-new-text}"
  status-badge-assigned:
    backgroundColor: "{colors.status-assigned-bg}"
    textColor: "{colors.status-assigned-text}"
  status-badge-in-progress:
    backgroundColor: "{colors.status-in-progress-bg}"
    textColor: "{colors.status-in-progress-text}"
  status-badge-resolved:
    backgroundColor: "{colors.status-resolved-bg}"
    textColor: "{colors.status-resolved-text}"
  status-badge-closed:
    backgroundColor: "{colors.status-closed-bg}"
    textColor: "{colors.status-closed-text}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  empty-state:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-muted}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    padding: "{spacing.xl}"
  form-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm}"
  form-field-error:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.danger}"
    typography: "{typography.body-sm}"
---

# NovaDesk Design System

## Overview

ระบบงานภายในสำนักงาน เน้นความชัดเจนและความน่าเชื่อถือ พื้นหลังสว่าง ตัวอักษรเข้ม ไม่ฉูดฉาด
ใช้สีเพื่อสื่อ "สถานะ" และ "การกระทำหลัก" เท่านั้น ไม่ใช้สีตกแต่ง

## Colors

ทุกสีตรงกับ Palette มาตรฐานของ Tailwind CSS 4 จึงใช้ class ของ Tailwind ได้ตรง ๆ

- **Primary (#1D4ED8, blue-700):** ปุ่มหลักและลิงก์ที่ต้องการให้กด ตอน hover ใช้ primary-hover (#1E40AF, blue-800)
- **Neutral (#F8FAFC, slate-50):** พื้นหลังของหน้า
- **Surface (#FFFFFF, white):** พื้นของการ์ด ฟอร์ม และปุ่มรอง
- **Border (#E2E8F0, slate-200):** เส้นขอบของการ์ดและช่องกรอก
- **Text (#0F172A, slate-900) / Text muted (#64748B, slate-500):** ตัวอักษรหลัก / ข้อความรองและคำอธิบาย
- **Danger (#B91C1C, red-700):** ข้อความ Error เท่านั้น
- **Status:** แต่ละสถานะมีคู่สีพื้น (ระดับ 100) กับสีตัวอักษร (ระดับ 800) ของตัวเอง ใช้ผ่าน StatusBadge เท่านั้น

| สถานะ         | Palette | พื้น      | ตัวอักษร  | ข้อความบนหน้าจอ |
| ------------- | ------- | --------- | --------- | --------------- |
| `new`         | sky     | `#E0F2FE` | `#075985` | ใหม่            |
| `assigned`    | violet  | `#EDE9FE` | `#5B21B6` | มอบหมายแล้ว     |
| `in_progress` | amber   | `#FEF3C7` | `#92400E` | กำลังดำเนินการ  |
| `resolved`    | emerald | `#D1FAE5` | `#065F46` | แก้ไขแล้ว       |
| `closed`      | slate   | `#E2E8F0` | `#334155` | ปิดแล้ว         |

## Typography

ใช้ฟอนต์ของระบบ (`system-ui`) เพื่อให้แสดงภาษาไทยได้ทันทีโดยไม่ต้องโหลดฟอนต์ (Windows ใช้ Leelawadee UI, macOS ใช้ Thonburi)

- **heading-lg:** หัวข้อหน้า
- **body-md:** เนื้อหาและช่องกรอก ใช้ line-height 1.6 เพื่อไม่ให้สระและวรรณยุกต์ภาษาไทยชนกัน
- **body-sm:** ข้อความช่วยเหลือและข้อความ Error ใต้ช่องกรอก
- **label-sm:** label ของฟอร์ม ปุ่ม และ Badge

## Layout

เนื้อหากว้างสูงสุด 1024px (Tailwind `max-w-5xl`) จัดกึ่งกลาง ระยะห่างทั้งหมดใช้สเกล spacing (4/8/16/24/40px) เท่านั้น

## Elevation & Depth

ออกแบบแบบแบน (flat) ไม่ใช้เงา แยกลำดับชั้นด้วยสีพื้น (หน้าใช้ neutral ส่วนการ์ดใช้ surface) และเส้นขอบสี border

## Shapes

ปุ่มและช่องกรอกใช้มุม md, การ์ดและ empty-state ใช้มุม lg, Badge ใช้มุม full

## Components

Component ที่ใช้ร่วมกันอยู่ใน `apps/web/src/components/` (จะเริ่มสร้างในงาน T14) ถ้ามี Component ที่ทำหน้าที่นั้นอยู่แล้วต้องใช้ตัวเดิม

| Component                              | ไฟล์               | Tailwind                                                                 |
| -------------------------------------- | ------------------ | ------------------------------------------------------------------------ |
| `page`                                 | `app/layout.tsx`   | `bg-slate-50 text-slate-900` ที่ `<body>`                                 |
| `divider`                              | —                  | `border-t border-slate-200` (สี border ใช้กับเส้นขอบของการ์ดและช่องกรอกด้วย) |
| `button-primary`                       | `button.tsx`       | `bg-blue-700 hover:bg-blue-800 text-white rounded-md px-4 py-2`          |
| `button-secondary`                     | `button.tsx`       | `border border-slate-200 bg-white text-slate-900 rounded-md px-4 py-2`   |
| `status-badge`                         | `status-badge.tsx` | `rounded-full px-2 py-1 text-sm font-medium` + คู่สีตามตาราง Status     |
| `card`                                 | `card.tsx`         | `rounded-lg border border-slate-200 bg-white p-4`                        |
| `empty-state`                          | `empty-state.tsx`  | การ์ดที่มีข้อความ text-muted และปุ่ม button-primary ชวนทำต่อ             |
| `form-field` / `form-field-error`      | `form-field.tsx`   | label + input + ข้อความ Error ใต้ช่อง (`text-red-700 text-sm`)          |

## Do's and Don'ts

- ✅ ทุก input, select, textarea ต้องมี label ที่ผูกด้วย `htmlFor` และ `id`
- ✅ แสดงข้อความ Error จาก API ใต้ช่องที่ผิด และแสดงข้อความรวมใน element ที่มี `role="alert"`
- ✅ ข้อความบนหน้าจอเป็นภาษาไทย ส่วนค่า enum ให้แปลงผ่านตาราง Status ข้างบน
- ✅ ใช้ primary กับการกระทำหลักเพียง 1 อย่างต่อหน้าจอ
- 🚫 ห้ามใช้สีนอก Token และห้ามใช้สีเพื่อสื่อสถานะโดยไม่มีข้อความกำกับ
- 🚫 ห้ามสร้าง Component ใหม่ที่ซ้ำกับรายการข้างต้น
