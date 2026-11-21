import Link from 'next/link'

import { NewRequestForm } from './new-request-form'

export default function NewRequestPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-6">
      <Link href="/requests" className="text-sm text-blue-700 hover:underline">
        ← กลับไปรายการคำขอ
      </Link>
      <h1 className="mt-4 text-2xl font-semibold">แจ้งคำขอ</h1>
      <div className="mt-6 max-w-2xl rounded-lg border border-slate-200 bg-white p-4 sm:p-6">
        <NewRequestForm />
      </div>
    </main>
  )
}
