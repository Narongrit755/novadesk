import 'server-only'

import type { components } from '@/lib/api-types'
import { getSession } from '@/lib/session'

export type Problem = components['schemas']['ProblemDetails']

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly problem: Problem,
  ) {
    super(problem.detail ?? problem.title)
    this.name = 'ApiError'
  }
}

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:4000'

// Server-side only: the browser never talks to the API directly, so no CORS and no spoofed identity headers.
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const session = await getSession()
  const headers = new Headers(init.headers)
  headers.set('x-user-email', session.email)
  headers.set('x-user-role', session.role)
  if (init.body !== undefined) headers.set('content-type', 'application/json')

  const res = await fetch(API_BASE_URL + path, { ...init, headers, cache: 'no-store' })
  if (!res.ok) {
    let problem: Problem
    try {
      problem = (await res.json()) as Problem
    } catch {
      problem = { type: 'about:blank', title: res.statusText || 'Error', status: res.status }
    }
    throw new ApiError(res.status, problem)
  }
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}
