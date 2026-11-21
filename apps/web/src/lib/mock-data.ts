import 'server-only'

import type { components } from '@/lib/api-types'

type Staff = components['schemas']['Staff']
type ServiceRequest = components['schemas']['ServiceRequest']

// Temporary data until the pages call the real API (Lab 7.3). All people and contents are fictional.
export const mockStaff: Staff[] = [
  { id: 1, name: 'สมชาย ใจดี', email: 'somchai@example.com', role: 'requester' },
  { id: 2, name: 'วิชัย ช่วยเหลือ', email: 'wichai@example.com', role: 'agent' },
]

export const mockRequests: ServiceRequest[] = [
  {
    id: 1,
    title: 'เครื่องพิมพ์ชั้น 3 พิมพ์ไม่ออก',
    description: 'เครื่องพิมพ์ใกล้ห้องประชุมชั้น 3 ขึ้นไฟสีแดงและไม่รับงานพิมพ์ตั้งแต่เช้า',
    category: 'it',
    priority: 'high',
    status: 'new',
    requesterId: 1,
    assigneeId: null,
    createdAt: '2026-11-20T09:15:00+07:00',
    updatedAt: '2026-11-20T09:15:00+07:00',
  },
  {
    id: 2,
    title: 'แอร์ห้องประชุมใหญ่ไม่เย็น',
    description: 'เปิดแอร์ห้องประชุมใหญ่แล้วมีแต่ลม อุณหภูมิในห้องสูงกว่า 30 องศา',
    category: 'facility',
    priority: 'medium',
    status: 'in_progress',
    requesterId: 1,
    assigneeId: 2,
    createdAt: '2026-11-19T13:40:00+07:00',
    updatedAt: '2026-11-20T10:05:00+07:00',
  },
  {
    id: 3,
    title: 'ขอหนังสือรับรองเงินเดือน',
    description: 'ขอหนังสือรับรองเงินเดือนฉบับภาษาไทย 1 ฉบับ สำหรับยื่นธนาคาร',
    category: 'hr',
    priority: 'low',
    status: 'resolved',
    requesterId: 1,
    assigneeId: 2,
    createdAt: '2026-11-18T08:30:00+07:00',
    updatedAt: '2026-11-19T16:20:00+07:00',
  },
]
