'use server'

import { categoryLabels, priorityLabels } from '@/lib/labels'

export type CreateRequestValues = {
  title: string
  description: string
  category: string
  priority: string
  requesterName: string
}

// Same shape as Problem Details in docs/api/openapi.yaml: a summary message plus errors keyed by field.
export type CreateRequestState = {
  ok?: boolean
  message?: string
  errors?: Record<string, string[]>
  values?: CreateRequestValues
}

function text(formData: FormData, name: string) {
  const value = formData.get(name)
  return typeof value === 'string' ? value.trim() : ''
}

// Simple checks for now. The real validation (Zod) lives in the API and is wired up in Lab 7.3.
export async function createRequest(_prev: CreateRequestState, formData: FormData): Promise<CreateRequestState> {
  const values: CreateRequestValues = {
    title: text(formData, 'title'),
    description: text(formData, 'description'),
    category: text(formData, 'category'),
    priority: text(formData, 'priority') || 'medium',
    requesterName: text(formData, 'requesterName'),
  }

  const errors: Record<string, string[]> = {}
  const add = (field: keyof CreateRequestValues, message: string) => {
    errors[field] = [...(errors[field] ?? []), message]
  }

  if (values.title.length < 5 || values.title.length > 150) add('title', 'หัวข้อต้องมี 5-150 ตัวอักษร')
  if (values.description.length < 10 || values.description.length > 5000)
    add('description', 'รายละเอียดต้องมี 10-5000 ตัวอักษร')
  if (!(values.category in categoryLabels)) add('category', 'กรุณาเลือกหมวดหมู่')
  if (!(values.priority in priorityLabels)) add('priority', 'ความสำคัญไม่ถูกต้อง')
  if (values.requesterName.length < 1 || values.requesterName.length > 100)
    add('requesterName', 'กรุณากรอกชื่อผู้แจ้ง (ไม่เกิน 100 ตัวอักษร)')

  if (Object.keys(errors).length > 0) {
    return { message: 'กรุณาแก้ไขข้อมูลที่ไม่ถูกต้อง', errors, values }
  }

  return { ok: true, message: 'ตรวจข้อมูลผ่านแล้ว (ยังไม่บันทึกจริง จะเชื่อม API ใน Lab 7.3)' }
}
