import { switchRole } from '@/app/actions'
import { roleLabels } from '@/lib/labels'
import { getSession } from '@/lib/session'

// Shows the mock user and lets them switch role (requester <-> agent).
export async function UserBar() {
  const session = await getSession()
  const other = session.role === 'agent' ? 'requester' : 'agent'

  return (
    <form action={switchRole} className="flex flex-wrap items-center gap-3 text-sm">
      <span>
        <span data-testid="current-user" className="font-medium">
          {session.name}
        </span>{' '}
        <span className="text-slate-500">({roleLabels[session.role]})</span>
      </span>
      <input type="hidden" name="role" value={other} />
      <button
        type="submit"
        className="rounded-md border border-slate-200 bg-white px-3 py-1 font-medium text-slate-900 hover:bg-slate-50"
      >
        สลับเป็น {roleLabels[other]}
      </button>
    </form>
  )
}
