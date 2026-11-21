export const STATUSES = ['new', 'assigned', 'in_progress', 'resolved', 'closed'] as const
export type RequestStatus = (typeof STATUSES)[number]

// สถานะที่เปลี่ยนผ่าน PATCH /status ได้ (การเข้าสู่ assigned ต้องผ่าน PATCH /assign เท่านั้น)
const transitions: Record<RequestStatus, readonly RequestStatus[]> = {
  new: ['closed'],
  assigned: ['in_progress', 'closed'],
  in_progress: ['resolved'],
  resolved: ['closed', 'in_progress'],
  closed: [],
}

export function canTransition(from: RequestStatus, to: RequestStatus) {
  return transitions[from].includes(to)
}

export function canAssign(status: RequestStatus) {
  return status === 'new' || status === 'assigned'
}
