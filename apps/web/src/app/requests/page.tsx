import Form from 'next/form'
import Link from 'next/link'
import { Suspense } from 'react'

import { EmptyState } from '@/components/empty-state'
import { FormField, inputClassName } from '@/components/form-field'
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
// button-secondary (DESIGN.md): the page already has its one primary action (+ แจ้งคำขอ).
const pagerLink =
  'rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50'

const PAGE_SIZE = 100
const SEARCH_MAX = 100

// ?q follows the API's SearchQuery (1-100 characters after trimming). Blank means "not searching", and the
// page trims, drops NUL and cuts at 100 itself so a hand-edited URL shows results instead of a 400 from the API.
// The cut counts UTF-16 units like the API's Zod max(100); a high surrogate left at the end (half an emoji)
// is dropped so the API never receives a broken character.
function parseSearch(value: string | string[] | undefined) {
  if (typeof value !== 'string') return undefined
  const cut = value.replaceAll('\u0000', '').trim().slice(0, SEARCH_MAX)
  const q = cut.replace(/[\uD800-\uDBFF]$/, '').trim()
  return q || undefined
}

// ?page must be a positive whole number. Anything else shows the first page instead of a 400 from the API.
function parsePage(value: string | string[] | undefined) {
  const page = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : 1
  return page >= 1 ? page : 1
}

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
  const { status, page: pageParam, q: qParam } = await searchParams
  const activeStatus: RequestStatus | undefined = isRequestStatus(status) ? status : undefined
  const page = parsePage(pageParam)
  const q = parseSearch(qParam)
  const query = new URLSearchParams({
    page: String(page),
    pageSize: String(PAGE_SIZE),
    ...(activeStatus ? { status: activeStatus } : {}),
    ...(q ? { q } : {}),
  })
  const { data: requests, meta } = await apiFetch<components['schemas']['ServiceRequestList']>(
    `/api/v1/requests?${query}`,
  )

  const lastPage = Math.max(1, Math.ceil(meta.total / meta.pageSize))
  const firstShown = (meta.page - 1) * meta.pageSize + 1
  const lastShown = firstShown + requests.length - 1
  // Every link on the page keeps the status filter and the search term (AC-16) unless it overrides them:
  // null clears a value. Page 1 has no ?page so the URL matches the filter links.
  type ListLink = { status?: RequestStatus | null; q?: string | null; page?: number }
  const listHref = (link: ListLink = {}) => {
    const s = link.status === undefined ? activeStatus : link.status
    const term = link.q === undefined ? q : link.q
    const target = link.page ?? 1
    const params = new URLSearchParams({
      ...(s ? { status: s } : {}),
      ...(term ? { q: term } : {}),
      ...(target > 1 ? { page: String(target) } : {}),
    })
    return params.size > 0 ? `/requests?${params}` : '/requests'
  }
  const pageHref = (target: number) => listHref({ page: target })
  const clearSearchHref = listHref({ q: null })

  const filters: { label: string; href: string; status?: RequestStatus }[] = [
    { label: 'ทั้งหมด', href: listHref({ status: null }) },
    ...requestStatuses.map((s) => ({ label: statusLabels[s], href: listHref({ status: s }), status: s })),
  ]

  return (
    <>
      {/* GET form: submitting goes to /requests?q=… (page resets to 1). The key resets the input when the
          term changes through a link, e.g. "ล้างการค้นหา". */}
      <Form action="/requests" role="search" className="mt-6 flex items-end gap-2">
        <div className="flex-1">
          <FormField label="ค้นหาจากหัวข้อ" htmlFor="request-search">
            <input
              key={q ?? ''}
              id="request-search"
              name="q"
              type="search"
              defaultValue={q}
              maxLength={SEARCH_MAX}
              placeholder="เช่น เครื่องพิมพ์"
              className={inputClassName}
            />
          </FormField>
        </div>
        {activeStatus && <input type="hidden" name="status" value={activeStatus} />}
        <button type="submit" className={pagerLink}>
          ค้นหา
        </button>
      </Form>

      <nav aria-label="ตัวกรองสถานะ" className="mt-4 flex flex-wrap gap-2">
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

      <p className="mt-4 text-sm text-slate-500">
        พบ {meta.total} รายการ
        {lastPage > 1 && requests.length > 0 && ` · แสดงรายการที่ ${firstShown}–${lastShown}`}
      </p>

      {requests.length === 0 && meta.total > 0 ? (
        <div className="mt-4">
          <EmptyState
            title="ไม่มีรายการในหน้านี้"
            description={`มีทั้งหมด ${lastPage} หน้า`}
            action={{ href: pageHref(1), label: 'กลับหน้าแรก' }}
          />
        </div>
      ) : requests.length === 0 && q ? (
        <div className="mt-4">
          <EmptyState
            title={`ไม่พบคำขอที่ตรงกับ “${q}”`}
            description="ลองใช้คำค้นอื่น หรือล้างการค้นหาเพื่อดูคำขอทั้งหมด"
            action={{ href: clearSearchHref, label: 'ล้างการค้นหา' }}
          />
        </div>
      ) : requests.length === 0 ? (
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

      {lastPage > 1 && page <= lastPage && (
        <nav aria-label="แบ่งหน้า" className="mt-4 flex items-center justify-between gap-4">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className={pagerLink}>
              ← ก่อนหน้า
            </Link>
          ) : (
            <span />
          )}
          <span className="text-sm text-slate-500">
            หน้า {page} จาก {lastPage}
          </span>
          {page < lastPage ? (
            <Link href={pageHref(page + 1)} className={pagerLink}>
              ถัดไป →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  )
}
