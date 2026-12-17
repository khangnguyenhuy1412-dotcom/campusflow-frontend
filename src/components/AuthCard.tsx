import type { ReactNode } from 'react'

/** A quiet home for the entire sign-in and email recovery flow. */
export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <div className="auth-layout">
      <div className="auth-form">
        <h1>{title}</h1>
        {subtitle && <p className="mt-2 text-sm leading-relaxed text-slate-600">{subtitle}</p>}
        <div className="mt-7">{children}</div>
      </div>
      <aside className="auth-poster">
        <img src="/campus-handover.webp" width="1200" height="800" alt="Hai sinh viên trao giáo trình trong sân trường" />
        <p className="display-title">Đồ cũ, <em>bạn mới.</em></p>
        <p>Gặp nhau trong trường, trao lại những món đồ còn hữu ích.</p>
      </aside>
    </div>
  )
}
