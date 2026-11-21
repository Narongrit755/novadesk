import 'server-only'

import { cookies } from 'next/headers'

import type { Role } from '@/lib/labels'

export const ROLE_COOKIE = 'nd-role'

export type Session = { email: string; name: string; role: Role }

// Mock Session: the role comes from a cookie and maps to a seeded staff member (apps/api/src/db/seed.ts).
const users: Record<Role, Session> = {
  requester: { email: 'somchai@example.com', name: 'สมชาย ใจดี', role: 'requester' },
  agent: { email: 'wichai@example.com', name: 'วิชัย ช่วยเหลือ', role: 'agent' },
}

export async function getSession(): Promise<Session> {
  const role = (await cookies()).get(ROLE_COOKIE)?.value
  return role === 'agent' ? users.agent : users.requester
}
