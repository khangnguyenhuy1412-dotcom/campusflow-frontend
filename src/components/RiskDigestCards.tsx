import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { aiApi } from '../api/endpoints'
import { fact } from '../lib/aiStatus'
import { formatPrice } from '../lib/format'
import { PAYOUT_RISK_LABELS } from '../lib/payments'
import type { PayoutRiskFlag } from '../api/types'
import { AiInsightCard } from './AiInsightCard'

type Row = Record<string, unknown>

const rows = (facts: Record<string, unknown>, path: string): Row[] => {
  const value = fact(facts, path)
  return Array.isArray(value) ? (value as Row[]) : []
}
const text = (value: unknown) => (value === null || value === undefined ? '' : String(value))
const money = (value: unknown) => formatPrice(Number(value) || 0)

function Section({ title, empty, children }: { title: string; empty: boolean; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="font-semibold text-slate-700 dark:text-slate-200">{title}</p>
      {empty ? <p className="text-slate-400">Không có.</p> : children}
    </div>
  )
}

/** Admins: the whole money queue at a glance, the riskiest transfers first, and patterns across all payments. */
export function PaymentDigestCard({ className }: { className?: string }) {
  return (
    <AiInsightCard
      className={className}
      title="AI tổng quan rủi ro thanh toán"
      description="Quét toàn bộ hàng chờ chi/hoàn tiền và lịch sử thanh toán: khoản nào nên kiểm tra trước, tài khoản ngân hàng dùng chung, cặp mua bán lặp lại bất thường. AI chỉ gợi ý, admin vẫn tự kiểm tra từng khoản."
      buttonLabel="Phân tích hàng chờ"
      load={aiApi.paymentDigest}
      renderFacts={(facts) => {
        const transfers = rows(facts, 'riskiestTransfers').filter((row) => Number(row.score) >= 10)
        const shared = rows(facts, 'patterns.sharedBankAccounts')
        const pairs = rows(facts, 'patterns.repeatedBuyerSellerPairs')
        const sellers = rows(facts, 'patterns.sellersWithRefundsOrLostComplaints')
        const buyers = rows(facts, 'patterns.buyersWithManyComplaints')
        return (
          <div className="space-y-3">
            <p>
              Đang chờ: <b>{text(fact(facts, 'queue.payoutsWaiting'))}</b> khoản chi ({money(fact(facts, 'queue.payoutsVnd'))}),{' '}
              <b>{text(fact(facts, 'queue.refundsWaiting'))}</b> khoản hoàn ({money(fact(facts, 'queue.refundsVnd'))}); bị chặn{' '}
              <b>{text(fact(facts, 'queue.blocked'))}</b>, có cờ rủi ro <b>{text(fact(facts, 'queue.withRiskFlags'))}</b>.
            </p>
            <Section title="Khoản nên kiểm tra trước" empty={transfers.length === 0}>
              <ul className="space-y-1">
                {transfers.map((row) => (
                  <li key={text(row.paymentId)}>
                    <b>#{text(row.paymentId)}</b> · {text(row.kind) === 'refund to buyer' ? 'hoàn cho' : 'chi cho'} {text(row.recipient)} ·{' '}
                    {money(row.amountVnd)} · {text(row.item)}
                    {Array.isArray(row.riskFlags) && row.riskFlags.length > 0 && (
                      <span className="text-rose-600"> · {(row.riskFlags as PayoutRiskFlag[]).map((flag) => PAYOUT_RISK_LABELS[flag] ?? flag).join(', ')}</span>
                    )}
                  </li>
                ))}
              </ul>
            </Section>
            <Section title="Nhiều người dùng chung một tài khoản ngân hàng" empty={shared.length === 0}>
              <ul className="list-disc pl-4">
                {shared.map((row) => (
                  <li key={text(row.users)}>{text(row.users)}</li>
                ))}
              </ul>
            </Section>
            <Section title="Cặp mua bán lặp lại" empty={pairs.length === 0}>
              <ul className="list-disc pl-4">
                {pairs.map((row) => (
                  <li key={`${text(row.buyer)}-${text(row.seller)}`}>
                    {text(row.buyer)} → {text(row.seller)}: {text(row.paidDeals)} giao dịch, {money(row.totalVnd)}; {text(row.completedWithin30Min)} xong trong 30 phút
                  </li>
                ))}
              </ul>
            </Section>
            <Section title="Người bán hay bị hoàn tiền / thua khiếu nại" empty={sellers.length === 0}>
              <ul className="list-disc pl-4">
                {sellers.map((row) => (
                  <li key={text(row.seller)}>
                    {text(row.seller)}: {text(row.refunds)} lần hoàn tiền, thua {text(row.complaintsLost)} khiếu nại / {text(row.paidSales)} đơn
                  </li>
                ))}
              </ul>
            </Section>
            <Section title="Người mua khiếu nại nhiều" empty={buyers.length === 0}>
              <ul className="list-disc pl-4">
                {buyers.map((row) => (
                  <li key={text(row.buyer)}>
                    {text(row.buyer)}: {text(row.complaints)} khiếu nại, đúng {text(row.won)}, bị bác {text(row.rejected)}
                  </li>
                ))}
              </ul>
            </Section>
          </div>
        )
      }}
    />
  )
}

/** Moderators: every open complaint and problem report in the order to handle them, with links. */
export function CaseDigestCard({ className }: { className?: string }) {
  return (
    <AiInsightCard
      className={className}
      title="AI sắp xếp hàng chờ vụ việc"
      description="Xếp toàn bộ khiếu nại và báo vấn đề đang mở theo mức gấp (tiền đang giữ, thời gian chờ, lịch sử hai bên) và chỉ ra vụ nào liên quan nhau. Người xử lý vẫn mở từng vụ để quyết định."
      buttonLabel="Sắp xếp hàng chờ"
      load={aiApi.caseDigest}
      renderFacts={(facts) => {
        const complaints = rows(facts, 'complaints')
        const problems = rows(facts, 'problemReports')
        const reports = rows(facts, 'openReportsByReason')
        return (
          <div className="space-y-3">
            <p>
              Đang mở: <b>{text(fact(facts, 'counts.openComplaints'))}</b> khiếu nại, <b>{text(fact(facts, 'counts.openProblemReports'))}</b> báo vấn đề.
            </p>
            <Section title="Khiếu nại (gấp nhất trước)" empty={complaints.length === 0}>
              <ol className="list-decimal space-y-1 pl-4">
                {complaints.map((row) => (
                  <li key={text(row.complaintId)}>
                    <Link to={`/admin/disputes?open=${text(row.complaintId)}`} className="font-medium text-brand-700 hover:underline">
                      Khiếu nại #{text(row.complaintId)}
                    </Link>{' '}
                    · {text(row.item)} · {text(row.buyer)} kiện {text(row.seller)} · giữ {money(row.moneyHeldVnd)} · chờ {text(row.ageHours)} giờ · điểm {text(row.priorityScore)}
                  </li>
                ))}
              </ol>
            </Section>
            <Section title="Báo vấn đề về giao dịch" empty={problems.length === 0}>
              <ol className="list-decimal space-y-1 pl-4">
                {problems.map((row) => (
                  <li key={text(row.conversationId)}>
                    <Link to={`/admin/support/${text(row.conversationId)}`} className="font-medium text-brand-700 hover:underline">
                      Hội thoại #{text(row.conversationId)}
                    </Link>{' '}
                    · {text(row.category)} · {text(row.reportedBy)} ({text(row.reporterRole) === 'buyer' ? 'người mua' : 'người bán'}) · giữ{' '}
                    {money(row.moneyHeldVnd)} · chờ {text(row.ageHours)} giờ{row.noStaffReplyYet ? ' · chưa ai trả lời' : ''}
                  </li>
                ))}
              </ol>
            </Section>
            <Section title="Báo cáo vi phạm đang mở" empty={reports.length === 0}>
              <p>
                {reports.map((row) => `${text(row.reason)}: ${text(row.open)}`).join(' · ')}{' '}
                <Link to="/admin/reports" className="text-brand-700 hover:underline">
                  Mở danh sách
                </Link>
              </p>
            </Section>
          </div>
        )
      }}
    />
  )
}
