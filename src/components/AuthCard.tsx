import { Gift, MessageCircle, PackageCheck, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'

const POINTS = [
  { icon: ShieldCheck, text: 'Chỉ sinh viên có email .edu.vn mới giao dịch được' },
  { icon: MessageCircle, text: 'Chat trực tiếp, hẹn gặp ngay trong trường' },
  { icon: PackageCheck, text: 'Người nhận xác nhận đã nhận đồ, có đánh giá uy tín' },
  { icon: Gift, text: 'Cho tặng đồ cũ cho khóa sau, miễn phí' },
]

/** Split-screen card shared by the login, register, verify and password pages. */
export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-line bg-surface shadow-card-hover lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-[#7b52ee] to-[#4f2bb8] p-10 text-white lg:block">
        <div className="relative flex h-full flex-col">
          <p className="text-sm font-medium text-white/75">CampusFlow</p>
          <h2 className="mt-3 text-3xl font-extrabold leading-tight">
            Chợ đồ dùng
            <br />
            <span className="text-brand-100">của sinh viên, cho sinh viên.</span>
          </h2>
          <ul className="mt-10 space-y-4">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-white/90">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
                  <Icon size={17} className="text-white" />
                </span>
                {text}
              </li>
            ))}
          </ul>
          <p className="mt-auto pt-10 text-xs text-white/70">Đồ cũ của bạn, kho báu của người khác.</p>
        </div>
      </div>
      <div className="p-6 sm:p-10">
        <h1 className="text-2xl font-bold tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
        <div className="mt-7">{children}</div>
      </div>
    </div>
  )
}
