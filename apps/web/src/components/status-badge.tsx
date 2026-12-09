import { statusLabels, type RequestStatus } from '@/lib/labels'

// Color pairs from the status-badge-* tokens in DESIGN.md (Tailwind 100 background / 800 text).
const statusClasses: Record<RequestStatus, string> = {
  new: 'bg-sky-100 text-sky-800',
  assigned: 'bg-violet-100 text-violet-800',
  in_progress: 'bg-amber-100 text-amber-800',
  resolved: 'bg-emerald-100 text-emerald-800',
  closed: 'bg-slate-200 text-slate-700',
}

export function StatusBadge({ status }: { status: RequestStatus }) {
  return (
    <span
      data-testid="status-badge"
      className={`inline-block rounded-full px-2 py-1 text-sm font-medium ${statusClasses[status]}`}
    >
      {statusLabels[status]}
    </span>
  )
}
