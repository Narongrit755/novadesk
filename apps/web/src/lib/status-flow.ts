import type { RequestStatus } from '@/lib/labels'

// Copy of the rules in apps/api/src/domain/status.ts (human-authored, T06). The web cannot import across
// workspaces, so keep these two in sync. This copy only decides which buttons to show; the API still
// enforces the rules and answers 409 when a change is not allowed.
const transitions: Record<RequestStatus, readonly RequestStatus[]> = {
  new: ['closed'],
  assigned: ['in_progress', 'closed'],
  in_progress: ['resolved'],
  resolved: ['closed', 'in_progress'],
  closed: [],
}

export function nextStatuses(status: RequestStatus): readonly RequestStatus[] {
  return transitions[status]
}

export function canAssign(status: RequestStatus) {
  return status === 'new' || status === 'assigned'
}
