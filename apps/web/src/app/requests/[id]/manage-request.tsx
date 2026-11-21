'use client'

import { useActionState } from 'react'

import { FormField, inputClassName } from '@/components/form-field'
import { statusLabels, type RequestStatus } from '@/lib/labels'
import { canAssign, nextStatuses } from '@/lib/status-flow'

import { assignRequest, changeStatus, type ManageState } from './actions'

type ManageRequestProps = {
  requestId: string
  status: RequestStatus
  assigneeId: string | null
  agents: { id: string; name: string }[]
}

const initialState: ManageState = {}
const primaryButton =
  'rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60'
const secondaryButton =
  'rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60'

// Agent-only actions. Which controls show follows lib/status-flow.ts; the API makes the final decision.
export function ManageRequest({ requestId, status, assigneeId, agents }: ManageRequestProps) {
  const [assignState, assignAction, assigning] = useActionState(assignRequest, initialState)
  const [statusState, statusAction, changing] = useActionState(changeStatus, initialState)
  const message = assignState.message ?? statusState.message
  const next = nextStatuses(status)

  return (
    <section className="mt-6 rounded-lg border border-slate-200 bg-white p-4" aria-labelledby="manage-heading">
      <h2 id="manage-heading" className="text-lg font-semibold">
        การจัดการงาน
      </h2>

      {message && (
        <div role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {message}
        </div>
      )}

      {canAssign(status) && (
        <form action={assignAction} className="mt-4 flex flex-wrap items-end gap-3">
          <input type="hidden" name="requestId" value={requestId} />
          <div className="min-w-56 flex-1">
            <FormField label="มอบหมายให้" htmlFor="assigneeId">
              <select id="assigneeId" name="assigneeId" defaultValue={assigneeId ?? ''} className={inputClassName}>
                <option value="" disabled>
                  เลือกเจ้าหน้าที่
                </option>
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <button type="submit" disabled={assigning} className={primaryButton}>
            {assigning ? 'กำลังมอบหมาย...' : 'มอบหมาย'}
          </button>
        </form>
      )}

      {next.length > 0 && (
        <form action={statusAction} className="mt-4 flex flex-wrap gap-2">
          <input type="hidden" name="requestId" value={requestId} />
          {next.map((s) => (
            <button key={s} type="submit" name="status" value={s} disabled={changing} className={secondaryButton}>
              เปลี่ยนเป็น {statusLabels[s]}
            </button>
          ))}
        </form>
      )}

      {!canAssign(status) && next.length === 0 && (
        <p className="mt-3 text-sm text-slate-500">คำขอนี้ปิดงานแล้ว ไม่มีการดำเนินการเพิ่มเติม</p>
      )}
    </section>
  )
}
