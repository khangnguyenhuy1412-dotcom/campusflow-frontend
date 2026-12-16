import { Gift, MessageCircle, QrCode, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'

const POINTS = [
  { icon: ShieldCheck, text: 'Chỉ sinh viên có email .edu.vn mới giao dịch được' },
  { icon: MessageCircle, text: 'Chat trực tiếp, hẹn gặp ngay trong trường' },
  { icon: QrCode, text: 'Xác nhận bàn giao bằng mã QR, có đánh giá uy tín' },
  { icon: Gift, text: 'Cho tặng đồ cũ cho khóa sau, miễn phí' },
]

/** Split-screen card shared by the login, register, verify and password pages. */
export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto grid my-2 max-w-5xl overflow-hidden rounded-lg border border-line bg-surface sm:my-6 lg:grid-cols-[1.1fr_1fr]">
      <div className="mx-auto w-full max-w-lg self-center p-5 sm:p-10">
        <h1 className="text-ink">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
        <div className="mt-7">{children}</div>
      </div>
      <aside className="auth-poster hidden flex-col justify-end lg:flex">
        <h2 className="display-title px-9 text-[2.65rem]">Chợ đồ cũ <br />của <span className="italic text-[#f1cfac]">sinh viên.</span></h2>
        <ul className="mt-6 mb-9 space-y-3 px-9">
          {POINTS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 text-sm font-medium text-white">
              <span className="shrink-0 text-[#f1cfac]" aria-hidden>
                <Icon size={17} />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  )
}
