import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Landmark } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { paymentsApi } from '../api/endpoints'
import type { PayoutAccount } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { usePayoutAccount } from '../hooks/usePayoutAccount'
import { errorMessage } from '../lib/errors'
import { Button, Field, Select } from './ui'

/** Banks students use most; "Ngân hàng khác" lets them type any other. */
const BANKS = ['Vietcombank', 'VietinBank', 'BIDV', 'Agribank', 'Techcombank', 'MB Bank', 'ACB', 'VPBank', 'TPBank', 'Sacombank', 'VIB', 'HDBank', 'OCB', 'SHB', 'MSB', 'Timo', 'Cake by VPBank']
const OTHER_BANK = 'Ngân hàng khác'

/** Accents removed, capitals: how Vietnamese banks print the account holder (same rule as the server). */
function holderFor(fullName: string): string {
  return fullName.replace(/đ/g, 'd').replace(/Đ/g, 'D').normalize('NFD').replace(/\p{M}+/gu, '').trim().replace(/\s+/g, ' ').toUpperCase()
}

/** Bank, number and (fixed) holder; saves straight away and updates the shared query. */
export function PayoutAccountForm({ current, onSaved, onCancel }: { current?: PayoutAccount | null; onSaved?: () => void; onCancel?: () => void }) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const known = current ? BANKS.includes(current.bankName) : true
  const [bank, setBank] = useState(current ? (known ? current.bankName : OTHER_BANK) : BANKS[0])
  const [otherBank, setOtherBank] = useState(current && !known ? current.bankName : '')
  const [number, setNumber] = useState(current?.accountNumber ?? '')
  const bankName = bank === OTHER_BANK ? otherBank.trim() : bank
  const numberInvalid = number.length > 0 && !/^\d{6,19}$/.test(number)

  const save = useMutation({
    mutationFn: () => paymentsApi.savePayoutAccount(bankName, number),
    onSuccess: (saved) => {
      queryClient.setQueryData(['payout-account'], saved)
      toast.success('Đã lưu tài khoản nhận tiền')
      onSaved?.()
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="Ngân hàng" value={bank} onChange={(event) => setBank(event.target.value)}>
          {[...BANKS, OTHER_BANK].map((name) => (
            <option key={name}>{name}</option>
          ))}
        </Select>
        {bank === OTHER_BANK && <Field label="Tên ngân hàng" value={otherBank} maxLength={100} onChange={(event) => setOtherBank(event.target.value)} />}
        <Field
          label="Số tài khoản"
          inputMode="numeric"
          value={number}
          maxLength={19}
          onChange={(event) => setNumber(event.target.value.replace(/\s/g, ''))}
          error={numberInvalid ? 'Số tài khoản gồm 6 đến 19 chữ số' : undefined}
        />
        <Field label="Chủ tài khoản" value={holderFor(user?.fullName ?? '')} readOnly hint="Luôn là họ tên của bạn, để tiền không bị chuyển nhầm người." />
      </div>
      <p className="text-xs text-slate-500">Mỗi lần thêm hoặc đổi tài khoản, bạn sẽ nhận một thông báo để kịp phát hiện nếu không phải bạn đổi.</p>
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Hủy
          </Button>
        )}
        <Button loading={save.isPending} disabled={!bankName || number.length < 6 || numberInvalid} onClick={() => save.mutate()}>
          Lưu tài khoản
        </Button>
      </div>
    </div>
  )
}

/**
 * Shown where money will reach the user (posting a sale, paying for a deal) when no bank account is saved yet,
 * so they can add it in place instead of going to Settings. Renders nothing once an account exists.
 */
export function PayoutAccountPrompt({ purpose }: { purpose: 'sell' | 'buy' }) {
  const account = usePayoutAccount()
  const [open, setOpen] = useState(false)
  if (account.isPending || account.data) return null
  return (
    <div className="space-y-3 rounded-xl border border-brand-100 bg-brand-50/60 p-4 text-sm">
      <div className="flex items-start gap-2">
        <Landmark size={18} className="mt-0.5 shrink-0 text-brand-600" />
        <div>
          <p className="font-semibold">Thêm tài khoản nhận tiền</p>
          <p className="text-slate-600">
            {purpose === 'sell'
              ? 'Tiền bán hàng vào ví CampusFlow của bạn; khi bạn rút, admin chuyển vào tài khoản này. Thêm sẵn để rút tiền không bị chậm.'
              : 'Tiền hoàn vào ví CampusFlow của bạn; khi bạn rút, admin chuyển vào tài khoản này.'}
          </p>
        </div>
      </div>
      {open ? (
        <PayoutAccountForm onCancel={() => setOpen(false)} />
      ) : (
        <Button size="sm" variant="soft" onClick={() => setOpen(true)}>
          Nhập tài khoản ngân hàng
        </Button>
      )}
    </div>
  )
}
