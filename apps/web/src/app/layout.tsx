import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'NovaDesk',
  description: 'ระบบแจ้งและติดตามคำขอบริการภายในองค์กร',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="th" className="h-full antialiased">
      {/* "page" token in DESIGN.md: neutral background (slate-50), text color (slate-900) */}
      <body className="min-h-full bg-slate-50 text-slate-900">{children}</body>
    </html>
  )
}
