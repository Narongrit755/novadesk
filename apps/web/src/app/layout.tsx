import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'

import { UserBar } from '@/components/user-bar'

import './globals.css'

export const metadata: Metadata = {
  title: 'NovaDesk',
  description: 'ระบบแจ้งและติดตามคำขอบริการภายในองค์กร',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="th" className="h-full antialiased">
      {/* "page" token in DESIGN.md: neutral background (slate-50), text color (slate-900) */}
      <body className="min-h-full bg-slate-50 text-slate-900">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <Link href="/requests" className="text-lg font-semibold">
              NovaDesk
            </Link>
            {/* Reads the role cookie, so it renders inside Suspense (cacheComponents) */}
            <Suspense fallback={null}>
              <UserBar />
            </Suspense>
          </div>
        </header>
        {children}
      </body>
    </html>
  )
}
