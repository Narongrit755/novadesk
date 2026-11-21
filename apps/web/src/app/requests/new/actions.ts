'use server'

import { redirect } from 'next/navigation'

import { ApiError, apiFetch } from '@/lib/api'
import type { components } from '@/lib/api-types'

export type CreateRequestValues = {
  title: string
  description: string
  category: string
  priority: string
  requesterName: string
}

// Same shape as Problem Details in docs/api/openapi.yaml: a summary message plus errors keyed by field.
export type CreateRequestState = {
  message?: string
  errors?: Record<string, string[]>
  values?: CreateRequestValues
}

function text(formData: FormData, name: string) {
  const value = formData.get(name)
  return typeof value === 'string' ? value : ''
}

// The API validates (Zod, trims whitespace) and answers with Problem Details; this action only relays it.
export async function createRequest(_prev: CreateRequestState, formData: FormData): Promise<CreateRequestState> {
  const values: CreateRequestValues = {
    title: text(formData, 'title'),
    description: text(formData, 'description'),
    category: text(formData, 'category'),
    priority: text(formData, 'priority') || 'medium',
    requesterName: text(formData, 'requesterName'),
  }

  let created: components['schemas']['ServiceRequest']
  try {
    created = await apiFetch('/api/v1/requests', { method: 'POST', body: JSON.stringify(values) })
  } catch (err) {
    if (err instanceof ApiError && err.status < 500) {
      return { message: err.problem.detail ?? err.problem.title, errors: err.problem.errors ?? {}, values }
    }
    console.error('[createRequest] API call failed:', err)
    return { message: 'ส่งคำขอไม่สำเร็จ กรุณาลองใหม่อีกครั้ง', values }
  }

  // redirect() throws, so it must stay outside the try/catch above.
  redirect(`/requests/${created.id}`)
}
