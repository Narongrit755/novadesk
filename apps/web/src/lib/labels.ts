import type { components } from '@/lib/api-types'

export type RequestStatus = components['schemas']['RequestStatus']
export type RequestPriority = components['schemas']['RequestPriority']
export type RequestCategory = components['schemas']['RequestCategory']

// Thai labels shown on screen. Status wording matches the Status table in DESIGN.md.
export const statusLabels: Record<RequestStatus, string> = {
  new: 'ใหม่',
  assigned: 'มอบหมายแล้ว',
  in_progress: 'กำลังดำเนินการ',
  resolved: 'แก้ไขแล้ว',
  closed: 'ปิดงาน',
}

export const priorityLabels: Record<RequestPriority, string> = {
  low: 'ต่ำ',
  medium: 'ปานกลาง',
  high: 'สูง',
  urgent: 'เร่งด่วน',
}

export const categoryLabels: Record<RequestCategory, string> = {
  it: 'ไอที',
  facility: 'อาคารสถานที่',
  hr: 'ทรัพยากรบุคคล',
  other: 'อื่น ๆ',
}

export type Role = components['schemas']['StaffRole']

export const roleLabels: Record<Role, string> = {
  requester: 'ผู้แจ้ง',
  agent: 'เจ้าหน้าที่',
}

// Ordered as in the state machine, for filters and selects.
export const requestStatuses = Object.keys(statusLabels) as RequestStatus[]

export function isRequestStatus(value: unknown): value is RequestStatus {
  return typeof value === 'string' && value in statusLabels
}
