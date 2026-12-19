import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { casesApi, choices, type CaseDetail, type CaseRow } from '../api/escrowCase'
import { PartyCase, TeamCase } from './EscrowCase'

vi.mock('../auth/useAuth', () => ({ useAuth: () => ({ user: { id: 9, roles: ['ROLE_ADMIN'] } }) }))

const row: CaseRow = {
  paymentId: 3, exchangeId: 5, ref: 'TEST', title: 'Sách', buyer: 'An', seller: 'Bình',
  buyerId: 1, sellerId: 2, amount: 145000, state: 'FROZEN', origin: 'FROZEN',
  stage: 'TAKEN', claimedBy: 9, buyerWaived: false, sellerWaived: false, disputeId: 4, verdict: 'OPEN',
}
const data: CaseDetail = { row, events: [], dispute: null, evidence: [] }
const returning = { ...data, row: { ...row, stage: 'RETURN' } }

function show(component: React.ReactNode) {
  return render(<QueryClientProvider client={new QueryClient()}>{component}</QueryClientProvider>)
}

afterEach(() => vi.restoreAllMocks())

describe('Hồ sơ trung gian', () => {
  it('giới hạn moderator ở yêu cầu và đề xuất', () => {
    expect(choices(row, false)).toEqual(['ASK_BUYER', 'ASK_SELLER', 'ASK_BOTH', 'PROPOSE_BUYER', 'PROPOSE_SELLER'])
    expect(choices({ ...row, stage: 'DONE' }, true)).toEqual([])
  })
  it('không cho hoàn ngay với hàng đã giao nếu thiếu một bên đồng thuận', () => {
    expect(choices(row, true)).not.toContain('NOT_DELIVERED')
    expect(choices({ ...row, buyerWaived: true }, true)).not.toContain('WAIVED_REFUND')
    expect(choices({ ...row, buyerWaived: true, sellerWaived: true }, true)).toContain('WAIVED_REFUND')
    expect(choices({ ...row, origin: 'REVIEW' }, true)).toContain('NOT_DELIVERED')
  })
  it('giữ hướng phán quyết cũ và chỉ cho xác minh sau khi báo từ chối', () => {
    expect(choices({ ...row, verdict: 'RESOLVED_FOR_BUYER' }, true)).not.toContain('PAY_SELLER')
    expect(choices({ ...row, stage: 'RETURN', verdict: 'RESOLVED_FOR_BUYER' }, true)).not.toContain('PAY_SELLER')
    expect(choices({ ...row, verdict: 'RESOLVED_FOR_SELLER' }, true)).not.toContain('REQUIRE_RETURN')
    expect(choices(returning.row, true)).toContain('PAY_SELLER')
    expect(choices(returning.row, true)).not.toContain('VERIFY_RETURN')
    expect(choices({ ...row, stage: 'REFUSED' }, true)).toContain('PAY_SELLER')
    expect(choices({ ...row, stage: 'REFUSED' }, true)).toContain('VERIFY_RETURN')
  })
  it('hiển thị nhãn hủy trả hàng khi giải ngân cho người bán lúc đang RETURN', () => {
    show(<TeamCase data={returning} />)
    expect(screen.getByRole('option', { name: 'Hủy yêu cầu trả hàng và giải ngân cho người bán' })).toBeInTheDocument()
  })
  it('yêu cầu xác nhận tên người nhận và số tiền trước khi gửi quyết định', async () => {
    const send = vi.spyOn(casesApi, 'review').mockResolvedValue(undefined)
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    show(<TeamCase data={data} />)
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'PAY_SELLER' } })
    const submit = screen.getByRole('button', { name: 'Xác nhận quyết định' })
    expect(submit).toBeDisabled()
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Đã kiểm tra' } })
    fireEvent.click(submit)
    expect(confirm.mock.calls[0][0]).toMatch(/145.*000.*Bình/)
    expect(send).not.toHaveBeenCalled()
    fireEvent.click(submit)
    await waitFor(() => expect(send).toHaveBeenCalledWith(5, 'PAY_SELLER', 'Đã kiểm tra', 145000))
  })
  it('không hiển thị quyết định cho nhân viên là một bên giao dịch', () => {
    show(<TeamCase data={{ ...data, row: { ...row, sellerId: 9 } }} />)
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })
  it('chỉ người mua tạo mã trả hàng', async () => {
    vi.spyOn(casesApi, 'respond').mockResolvedValue({ code: 'ABCD2345' })
    show(<PartyCase data={returning} seller={false} />)
    fireEvent.click(screen.getByRole('button', { name: 'Tạo mã trả hàng' }))
    expect(await screen.findByText('ABCD2345')).toBeVisible()
    expect(screen.queryByText('Đã nhận lại hàng')).not.toBeInTheDocument()
  })
  it('người bán chỉ xác nhận sau khi nhập đủ mã', () => {
    show(<PartyCase data={returning} seller />)
    expect(screen.queryByText('Tạo mã trả hàng')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Đã nhận lại hàng' })).toBeDisabled()
  })
})
