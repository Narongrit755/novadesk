import Link from 'next/link'

type EmptyStateProps = {
  title: string
  description?: string
  action?: { href: string; label: string }
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-slate-500">
      <p className="text-base font-medium text-slate-900">{title}</p>
      {description && <p className="mt-2">{description}</p>}
      {action && (
        <Link
          href={action.href}
          className="mt-6 inline-block rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
        >
          {action.label}
        </Link>
      )}
    </div>
  )
}
