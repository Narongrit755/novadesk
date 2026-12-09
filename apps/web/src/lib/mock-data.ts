import 'server-only'

import type { components } from '@/lib/api-types'

type Staff = components['schemas']['Staff']
type ServiceRequest = components['schemas']['ServiceRequest']
type RequestEvent = components['schemas']['RequestEvent']

// Temporary data until the pages call the real API (Lab 7.3). All people and contents are fictional.
export const mockStaff: Staff[] = [
  { id: '00000000-0000-4000-8000-000000000001', name: 'สมชาย ใจดี', email: 'somchai@example.com', role: 'requester' },
  { id: '00000000-0000-4000-8000-000000000002', name: 'วิชัย ช่วยเหลือ', email: 'wichai@example.com', role: 'agent' },
]

export const mockRequests: ServiceRequest[] = [
  {
    id: '10000000-0000-4000-8000-000000000001',
    title: 'เครื่องพิมพ์ชั้น 3 พิมพ์ไม่ออก',
    description: 'เครื่องพิมพ์ใกล้ห้องประชุมชั้น 3 ขึ้นไฟสีแดงและไม่รับงานพิมพ์ตั้งแต่เช้า',
    category: 'it',
    priority: 'high',
    status: 'new',
    requesterName: 'สมชาย ใจดี',
    requesterId: '00000000-0000-4000-8000-000000000001',
    assigneeId: null,
    createdAt: '2026-11-20T09:15:00+07:00',
    updatedAt: '2026-11-20T09:15:00+07:00',
  },
  {
    id: '10000000-0000-4000-8000-000000000002',
    title: 'แอร์ห้องประชุมใหญ่ไม่เย็น',
    description: 'เปิดแอร์ห้องประชุมใหญ่แล้วมีแต่ลม อุณหภูมิในห้องสูงกว่า 30 องศา',
    category: 'facility',
    priority: 'medium',
    status: 'in_progress',
    requesterName: 'สมชาย ใจดี',
    requesterId: '00000000-0000-4000-8000-000000000001',
    assigneeId: '00000000-0000-4000-8000-000000000002',
    createdAt: '2026-11-19T13:40:00+07:00',
    updatedAt: '2026-11-20T10:05:00+07:00',
  },
  {
    id: '10000000-0000-4000-8000-000000000003',
    title: 'ขอหนังสือรับรองเงินเดือน',
    description: 'ขอหนังสือรับรองเงินเดือนฉบับภาษาไทย 1 ฉบับ สำหรับยื่นธนาคาร',
    category: 'hr',
    priority: 'low',
    status: 'resolved',
    requesterName: 'สมชาย ใจดี',
    requesterId: '00000000-0000-4000-8000-000000000001',
    assigneeId: '00000000-0000-4000-8000-000000000002',
    createdAt: '2026-11-18T08:30:00+07:00',
    updatedAt: '2026-11-19T16:20:00+07:00',
  },
]

// Status history per request (ADR-0001: one row per change, fromStatus is null for creation).
export const mockEvents: RequestEvent[] = [
  {
    id: '20000000-0000-4000-8000-000000000001',
    requestId: '10000000-0000-4000-8000-000000000001',
    actorId: '00000000-0000-4000-8000-000000000001',
    fromStatus: null,
    toStatus: 'new',
    note: null,
    createdAt: '2026-11-20T09:15:00+07:00',
  },

  {
    id: '20000000-0000-4000-8000-000000000002',
    requestId: '10000000-0000-4000-8000-000000000002',
    actorId: '00000000-0000-4000-8000-000000000001',
    fromStatus: null,
    toStatus: 'new',
    note: null,
    createdAt: '2026-11-19T13:40:00+07:00',
  },
  {
    id: '20000000-0000-4000-8000-000000000003',
    requestId: '10000000-0000-4000-8000-000000000002',
    actorId: '00000000-0000-4000-8000-000000000002',
    fromStatus: 'new',
    toStatus: 'assigned',
    note: 'มอบหมายให้วิชัย',
    createdAt: '2026-11-19T14:10:00+07:00',
  },
  {
    id: '20000000-0000-4000-8000-000000000004',
    requestId: '10000000-0000-4000-8000-000000000002',
    actorId: '00000000-0000-4000-8000-000000000002',
    fromStatus: 'assigned',
    toStatus: 'in_progress',
    note: 'นัดช่างแอร์เข้าตรวจพรุ่งนี้เช้า',
    createdAt: '2026-11-20T10:05:00+07:00',
  },

  {
    id: '20000000-0000-4000-8000-000000000005',
    requestId: '10000000-0000-4000-8000-000000000003',
    actorId: '00000000-0000-4000-8000-000000000001',
    fromStatus: null,
    toStatus: 'new',
    note: null,
    createdAt: '2026-11-18T08:30:00+07:00',
  },
  {
    id: '20000000-0000-4000-8000-000000000006',
    requestId: '10000000-0000-4000-8000-000000000003',
    actorId: '00000000-0000-4000-8000-000000000002',
    fromStatus: 'new',
    toStatus: 'assigned',
    note: null,
    createdAt: '2026-11-18T09:00:00+07:00',
  },
  {
    id: '20000000-0000-4000-8000-000000000007',
    requestId: '10000000-0000-4000-8000-000000000003',
    actorId: '00000000-0000-4000-8000-000000000002',
    fromStatus: 'assigned',
    toStatus: 'in_progress',
    note: null,
    createdAt: '2026-11-18T13:00:00+07:00',
  },
  {
    id: '20000000-0000-4000-8000-000000000008',
    requestId: '10000000-0000-4000-8000-000000000003',
    actorId: '00000000-0000-4000-8000-000000000002',
    fromStatus: 'in_progress',
    toStatus: 'resolved',
    note: 'ออกหนังสือรับรองแล้ว รับได้ที่ฝ่ายบุคคล',
    createdAt: '2026-11-19T16:20:00+07:00',
  },
]
