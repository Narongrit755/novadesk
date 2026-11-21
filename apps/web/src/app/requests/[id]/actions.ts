'use server'

import { refresh } from 'next/cache'

import { ApiError, apiFetch } from '@/lib/api'

export type ManageState = { message?: string }

function field(formData: FormData, name: string) {
  const value = formData.get(name)
  return typeof value === 'string' ? value : ''
}

// Relay API errors (403, 409, 400) as a message; on success refresh the page so badge and timeline update.
async function patch(path: string, body: unknown): Promise<ManageState> {
  try {
    await apiFetch(path, { method: 'PATCH', body: JSON.stringify(body) })
  } catch (err) {
    if (err instanceof ApiError) {
      const fieldErrors = Object.values(err.problem.errors ?? {}).flat()
      return { message: fieldErrors[0] ?? err.problem.detail ?? err.problem.title }
    }
    throw err
  }
  refresh()
  return {}
}

export async function assignRequest(_prev: ManageState, formData: FormData): Promise<ManageState> {
  return patch(`/api/v1/requests/${field(formData, 'requestId')}/assign`, {
    assigneeId: field(formData, 'assigneeId'),
  })
}

export async function changeStatus(_prev: ManageState, formData: FormData): Promise<ManageState> {
  return patch(`/api/v1/requests/${field(formData, 'requestId')}/status`, { status: field(formData, 'status') })
}
