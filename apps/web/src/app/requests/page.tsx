import Link from 'next/link'
import { Suspense } from 'react'

import { EmptyState } from '@/components/empty-state'
import { StatusBadge } from '@/components/status-badge'
import {
  categoryLabels,
  isRequestStatus,
  priorityLabels,
  requestStatuses,
  statusLabels,
  type RequestStatus,
} from '@/lib/labels'
import { apiFetch } from '@/lib/api'
import type { components } from '@/lib/api-types'

type RequestsPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

const filterBase = 'rounded-full border px-3 py-1 text-sm font-medium'
const filterIdle = `${filterBase} border-slate-200 bg-white text-slate-700 hover:bg-slate-50`
const filterActive = `${filterBase} border-blue-700 bg-blue-700 text-white`

// The header does not depend on the URL, so it stays in the shell. Reading searchParams happens
// inside <Suspense> (Next.js 16 with cacheComponents: see "Move URL data behind Suspense" in the docs).
export default function RequestsPage({ searchParams }: RequestsPageProps) {
  return (
    <main className="mx-auto max-w-5xl px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">รายการคำขอ</h1>
        <Link
          href="/requests/new"
          className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
        >
          + แจ้งคำขอ
        </Link>
      </div>

      <Suspense fallback={<p className="mt-6 text-sm text-slate-500">กำลังโหลดรายการ…</p>}>
        <FilteredRequestList searchParams={searchParams} />
      </Suspense>
    </main>
  )
}

async function FilteredRequestList({ searchParams }: RequestsPageProps) {
  const { status } = await searchParams
  const activeStatus: RequestStatus | undefined = isRequestStatus(status) ? status : undefined
  const query = new URLSearchParams({ pageSize: '100', ...(activeStatus ? { status: activeStatus } : {}) })
  const { data: requests, meta } = await apiFetch<components['schemas']['ServiceRequestList']>(
    `/api/v1/requests?${query}`,
  )

  const filters: { label: string; href: string; status?: RequestStatus }[] = [
    { label: 'ทั้งหมด', href: '/requests' },
    ...requestStatuses.map((s) => ({ label: statusLabels[s], href: `/requests?status=${s}`, status: s })),
  ]

  return (
    <>
      <nav aria-label="ตัวกรองสถานะ" className="mt-6 flex flex-wrap gap-2">
        {filters.map((f) => {
          const isActive = f.status === activeStatus
          return (
            <Link
              key={f.href}
              href={f.href}
              aria-current={isActive ? 'page' : undefined}
              className={isActive ? filterActive : filterIdle}
            >
              {f.label}
            </Link>
          )
        })}
      </nav>

      <p className="mt-4 text-sm text-slate-500">พบ {meta.total} รายการ</p>

      {requests.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="ไม่มีคำขอในสถานะนี้"
            description="ลองเลือกสถานะอื่น หรือดูคำขอทั้งหมด"
            action={{ href: '/requests', label: 'ดูทั้งหมด' }}
          />
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
          {requests.map((r) => (
            <li key={r.id}>
              <Link
                href={`/requests/${r.id}`}
                className="flex flex-wrap items-center justify-between gap-2 p-4 hover:bg-slate-50"
              >
                <div>
                  <p className="font-medium text-slate-900">{r.title}</p>
                  <p className="text-sm text-slate-500">
                    {categoryLabels[r.category]} · ความสำคัญ: {priorityLabels[r.priority]}
                  </p>
                </div>
                <StatusBadge status={r.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
