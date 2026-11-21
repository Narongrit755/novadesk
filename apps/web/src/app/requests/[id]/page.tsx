import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { StatusBadge } from '@/components/status-badge'
import { categoryLabels, priorityLabels, statusLabels } from '@/lib/labels'
import { mockEvents, mockRequests, mockStaff } from '@/lib/mock-data'

type RequestPageProps = {
  params: Promise<{ id: string }>
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const dateTime = new Intl.DateTimeFormat('th-TH', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Bangkok',
})

// The back link does not depend on the URL; reading params happens inside <Suspense> (cacheComponents).
export default function RequestPage({ params }: RequestPageProps) {
  return (
    <main className="mx-auto max-w-5xl px-4 py-6">
      <Link href="/requests" className="text-sm text-blue-700 hover:underline">
        ← กลับไปรายการคำขอ
      </Link>
      <Suspense fallback={<p className="mt-6 text-sm text-slate-500">กำลังโหลดคำขอ…</p>}>
        <RequestDetail params={params} />
      </Suspense>
    </main>
  )
}

async function RequestDetail({ params }: RequestPageProps) {
  const { id } = await params
  const request = UUID.test(id) ? mockRequests.find((r) => r.id === id.toLowerCase()) : undefined
  if (!request) {
    notFound()
  }

  // Timeline order from ADR-0001: oldest first by createdAt (id only breaks exact ties).
  const events = mockEvents
    .filter((e) => e.requestId === request.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
  const staffName = (staffId: string) => mockStaff.find((s) => s.id === staffId)?.name ?? 'ผู้ใช้ที่ไม่รู้จัก'

  return (
    <>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">คำขอ #{request.id.slice(0, 8)}</p>
          <h1 className="text-2xl font-semibold">{request.title}</h1>
        </div>
        <StatusBadge status={request.status} />
      </div>

      <p className="mt-2 text-sm text-slate-500">
        {categoryLabels[request.category]} · ความสำคัญ: {priorityLabels[request.priority]} · ผู้แจ้ง:{' '}
        {request.requesterName}
      </p>

      <section className="mt-6 rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-medium text-slate-500">รายละเอียด</h2>
        <p className="mt-2 whitespace-pre-line">{request.description}</p>
      </section>

      <section className="mt-6">
        <h2 className="text-lg font-semibold">ประวัติสถานะ</h2>
        <ol data-testid="timeline" className="mt-3 space-y-3 border-l-2 border-slate-200 pl-4">
          {events.map((e) => (
            <li key={e.id} className="rounded-lg border border-slate-200 bg-white p-3">
              <p className="text-sm text-slate-500">
                <time dateTime={e.createdAt}>{dateTime.format(new Date(e.createdAt))}</time> · {staffName(e.actorId)}
              </p>
              <p className="font-medium">
                {e.fromStatus === null
                  ? `สร้างคำขอ (${statusLabels[e.toStatus]})`
                  : `${statusLabels[e.fromStatus]} → ${statusLabels[e.toStatus]}`}
              </p>
              {e.note && <p className="mt-1 text-sm">{e.note}</p>}
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
