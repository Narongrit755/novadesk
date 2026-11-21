'use server'

import { refresh } from 'next/cache'
import { cookies } from 'next/headers'

import { ROLE_COOKIE } from '@/lib/session'

export async function switchRole(formData: FormData) {
  const role = formData.get('role') === 'agent' ? 'agent' : 'requester'
  ;(await cookies()).set(ROLE_COOKIE, role, { path: '/', httpOnly: true, sameSite: 'lax' })
  refresh()
}
