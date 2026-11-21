import { describe, expect, it } from 'vitest'

import { canAssign, canTransition, STATUSES, type RequestStatus } from '../src/domain/status.js'

// Expected PATCH /status transitions (entering `assigned` only happens through PATCH /assign).
const allowed: Record<RequestStatus, RequestStatus[]> = {
  new: ['closed'],
  assigned: ['in_progress', 'closed'],
  in_progress: ['resolved'],
  resolved: ['closed', 'in_progress'],
  closed: [],
}

describe('canTransition', () => {
  for (const from of STATUSES) {
    for (const to of STATUSES) {
      const expected = allowed[from].includes(to)
      it(`${from} -> ${to} is ${expected ? 'allowed' : 'rejected'}`, () => {
        expect(canTransition(from, to)).toBe(expected)
      })
    }
  }

  it('never allows skipping straight to resolved from new (AC-09)', () => {
    expect(canTransition('new', 'resolved')).toBe(false)
  })
})

describe('canAssign', () => {
  it.each(STATUSES)('%s', (status) => {
    expect(canAssign(status)).toBe(status === 'new' || status === 'assigned')
  })
})
