import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { auditApi, type AuditRow } from '../api/financeAudit'
import { FinanceAudit } from './FinanceAudit'

vi.mock('../auth/useAuth', () => ({ useAuth: () => ({ user: { id: 5, roles: ['ROLE_ADMIN'] } }) }))

const row: AuditRow = {
  source: 'PAYMENT', id: 71, ref: 'PAY123', bankRef: 'SIM-TEST123', exchangeId: 48,
  userId: 23, amount: 400000, actual: 0, status: 'SETTLED', state: 'RELEASED',
  issue: 'NO_CREDIT', followUp: null, updatedAt: '2026-12-18T00:00:00Z',
}
const report = { total: 1, alerts: 1, pending: 0, rows: [row] }
function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<MemoryRouter><QueryClientProvider client={client}><FinanceAudit /></QueryClientProvider></MemoryRouter>)
}
afterEach(() => { vi.restoreAllMocks() })

describe('Đối soát tài chính', () => {
  it('lọc riêng sai lệch và phân trang theo kết quả đã lọc', async () => {
    const load = vi.spyOn(auditApi, 'report').mockResolvedValue({ ...report, total: 40 })
    mount()
    await screen.findByText('PAY123')
    fireEvent.click(screen.getByRole('button', { name: 'Sau →' }))
    await waitFor(() => expect(load).toHaveBeenCalledWith('', 'ALL', 1))
    fireEvent.click(screen.getByRole('button', { name: /Sai lệch/ }))
    await waitFor(() => expect(load).toHaveBeenCalledWith('', 'ALERT', 0))
    expect(screen.queryByRole('button', { name: 'Sau →' })).not.toBeInTheDocument()
  })

  it('tra cứu mã và xem lịch sử, từ giao dịch sang ví nhận', async () => {
    const load = vi.spyOn(auditApi, 'report').mockResolvedValue(report)
    vi.spyOn(auditApi, 'timeline').mockResolvedValue([{
      action: 'RELEASED', actor: null, at: '2026-12-18T00:00:00Z', note: 'Ghi nhận giải ngân',
      walletId: null, delta: null, heldDelta: null, availableAfter: null, heldAfter: null, withdrawalId: null,
    }])
    mount()
    fireEvent.change(screen.getByLabelText('Mã tra cứu'), { target: { value: '  PAY123 ' } })
    fireEvent.click(screen.getByRole('button', { name: /Tra cứu/ }))
    await waitFor(() => expect(load).toHaveBeenCalledWith('PAY123', 'ALL', 0))
    fireEvent.click(await screen.findByText('PAY123'))
    expect(await screen.findByText('Ghi nhận giải ngân')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: /Xem ví #23/ }))
    await waitFor(() => expect(load).toHaveBeenCalledWith('U-23', 'ALL', 0))
  })

  it('phân biệt hồ sơ đang chờ và sai lệch tài chính', async () => {
    vi.spyOn(auditApi, 'report').mockResolvedValue({ ...report, alerts: 0, pending: 1,
      rows: [{ ...row, state: 'FROZEN', status: 'PAID', userId: null, issue: null, followUp: 'REVIEW' }] })
    vi.spyOn(auditApi, 'timeline').mockResolvedValue([])
    mount()
    fireEvent.click(await screen.findByText('Chờ xử lý hồ sơ'))
    expect(screen.getByRole('link', { name: 'Mở hồ sơ phân xử' })).toHaveAttribute('href', '/admin/disputes?case=48')
    expect(screen.queryByText('Khớp sổ')).not.toBeInTheDocument()
  })

  it('không báo khớp sổ khi API lỗi', async () => {
    vi.spyOn(auditApi, 'report').mockRejectedValue(new Error('Mất kết nối'))
    mount()
    await screen.findByRole('alert')
    expect(screen.queryByText('Khớp sổ')).not.toBeInTheDocument()
  })
})
