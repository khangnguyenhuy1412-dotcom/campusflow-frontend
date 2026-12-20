import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, Ellipsis, GraduationCap, MessageCircle, Pencil, Settings, ShieldCheck, Sparkles, Star } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { assetUrl } from '../api/client'
import { chatApi, usersApi } from '../api/endpoints'
import type { PublicProfile } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { useBlockedUsers } from '../hooks/useBlockedUsers'
import { errorMessage } from '../lib/errors'
import { formatDate } from '../lib/format'
import { isAdmin } from '../lib/moderation'
import { BlockButton } from './BlockButton'
import { FollowButton } from './FollowButton'
import { ProfileAvatar, ProfilePhoto } from './ProfilePhoto'
import { pickBadges, pickFrame, pickTheme } from '../lib/rewardDecor'
import { RewardTitleBadge, ThemeBanner } from './RewardDecor'
import { ReportButton } from './ReportButton'
import { Button, Modal, TextArea } from './ui'

function EditBio({ profile }: { profile: PublicProfile }) {
  const client = useQueryClient()
  const [draft, setDraft] = useState<string | null>(null)
  const save = useMutation({
    mutationFn: (value: string) => usersApi.updateBio(value.trim()),
    onSuccess: async () => {
      setDraft(null)
      await client.invalidateQueries({ queryKey: ['profile', profile.id] })
      toast.success('Đã cập nhật giới thiệu')
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  const close = () => { if (!save.isPending) setDraft(null) }
  return (
    <>
      <button type="button" className="inline-flex min-h-10 items-center gap-1.5 text-sm text-brand-700 hover:underline" onClick={() => setDraft(profile.bio ?? '')}>
        <Pencil size={14} /> {profile.bio ? 'Sửa giới thiệu' : 'Thêm giới thiệu'}
      </button>
      <Modal open={draft !== null} onClose={close} title="Giới thiệu bản thân">
        <TextArea aria-label="Giới thiệu" rows={4} value={draft ?? ''} autoFocus maxLength={160} disabled={save.isPending}
          placeholder="Bạn thích gì, đang tìm hay muốn trao lại món đồ nào?" onChange={(event) => setDraft(event.target.value)} />
        <div className="mt-2 flex gap-4 text-xs text-slate-600">
          <span>Hiển thị công khai. Tránh ghi số điện thoại, địa chỉ hoặc mã sinh viên.</span>
          <span>{draft?.length ?? 0}/160</span>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" disabled={save.isPending} onClick={close}>Hủy</Button>
          <Button loading={save.isPending} disabled={draft?.trim() === (profile.bio ?? '')} onClick={() => save.mutate(draft ?? '')}>
            {draft?.trim() ? 'Lưu giới thiệu' : 'Gỡ giới thiệu'}
          </Button>
        </div>
      </Modal>
    </>
  )
}

function ContactActions({ profile }: { profile: PublicProfile }) {
  const { user, status } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const client = useQueryClient()
  const menu = useRef<HTMLDetailsElement>(null)
  const blocks = useBlockedUsers()
  const blocked = blocks.data?.content.some((entry) => entry.id === profile.id)
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (menu.current && !menu.current.contains(e.target as Node)) menu.current.open = false
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])
  const start = useMutation({
    mutationFn: () => chatApi.direct(profile.id),
    onSuccess: (conversation) => {
      client.setQueryData(['conversation', conversation.id], conversation)
      void client.invalidateQueries({ queryKey: ['conversations'] })
      navigate('/chat/' + conversation.id)
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
  function message() {
    if (status !== 'authenticated') return navigate('/login', { state: { from: location.pathname } })
    if (!user?.verified) return navigate('/verify-email')
    start.mutate()
  }
  return (
    <div className="profile-actions">
      {profile.acceptsDirectChat && !blocked && (
        <Button loading={start.isPending} onClick={message}><MessageCircle size={17} /> Nhắn tin</Button>
      )}
      <FollowButton userId={profile.id} />
      <details ref={menu} className="relative" onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.currentTarget.open = false
          event.currentTarget.querySelector('summary')?.focus()
        }
      }}>
        <summary aria-label="Thao tác khác" title="Thao tác khác"><Ellipsis size={19} /></summary>
        <div className="profile-menu">
          <BlockButton userId={profile.id} userName={profile.fullName} />
          <ReportButton targetType="USER" targetId={profile.id} />
        </div>
      </details>
    </div>
  )
}

export function ProfileHeader({ profile, isMe, decor }: { profile: PublicProfile; isMe: boolean; decor?: string[] }) {
  const { user } = useAuth()
  const cover = assetUrl(profile.coverUrl)
  const frame = pickFrame(decor)
  const theme = pickTheme(decor)
  const titles = pickBadges(decor)
  const rated = profile.reviewCount > 0 && profile.reputationScore != null
  return (
    <section className="profile-intro" aria-label="Hồ sơ sinh viên">
      <div className="profile-cover relative">
        {theme && <ThemeBanner theme={theme} />}
        {!theme && cover && <img key={cover} src={cover} alt="" className="absolute inset-0 size-full object-cover" onError={(e) => { e.currentTarget.hidden = true }} />}
        {isMe && (theme ? (
          <div className="cover-buttons">
            <Link className="profile-edit" to="/me/rewards?tab=active"><Sparkles size={16} /> Quản lý bìa</Link>
          </div>
        ) : <ProfilePhoto kind="cover" resettable={!!profile.coverUrl} />)}
      </div>
      <div className="profile-identity">
        <ProfileAvatar name={profile.fullName} url={profile.avatarUrl} size={108} editable={isMe} frame={frame} />
        <div className="profile-name">
          <h1>{profile.fullName} {profile.verified && <ShieldCheck className="inline-block text-deal-700" size={22} aria-label="Đã xác thực email sinh viên" />}</h1>
          {titles.length > 0 && (
            <div className="profile-titles">
              {titles.map(code => <RewardTitleBadge key={code} code={code} />)}
            </div>
          )}
          <div className="profile-meta">
            {profile.university && <span><GraduationCap size={16} /> {profile.university}</span>}
            <span><CalendarDays size={15} /> Tham gia {formatDate(profile.joinedAt)}</span>
          </div>
        </div>
        {isMe ? (
          <div className="profile-actions">
            {!isAdmin(user?.roles) && (
              <Link to="/me/rewards?tab=owned" className="profile-edit"><Sparkles size={16} /> Trang trí hồ sơ</Link>
            )}
            <Link to="/settings#ho-so" className="profile-edit"><Settings size={16} /> Chỉnh sửa hồ sơ</Link>
          </div>
        ) : !isAdmin(user?.roles) && <ContactActions profile={profile} />}
      </div>
      {(profile.bio || isMe) && (
        <div className="profile-bio">
          {profile.bio && <p>{profile.bio}</p>}
          {isMe && <EditBio profile={profile} />}
        </div>
      )}
      <dl className="profile-numbers">
        <div title={rated && profile.reviewBreakdown ? 'Đánh giá từ giao dịch thanh toán qua CampusFlow được tính đủ điểm; giao dịch trực tiếp tính một nửa; chưa xác nhận nhận đồ tính ít nhất.' : undefined}>
          <dt>{rated ? profile.reviewCount + ' đánh giá' : 'Chưa có đánh giá'}{rated && profile.reviewBreakdown && (
            <span className="block text-[11px] font-normal">
              {profile.reviewBreakdown.viaCampusflow} qua CampusFlow · {profile.reviewBreakdown.inPerson} trực tiếp
              {profile.reviewBreakdown.unconfirmed > 0 && ` · ${profile.reviewBreakdown.unconfirmed} chưa xác nhận`}
            </span>
          )}</dt>
          <dd>{rated ? <>{profile.reputationScore?.toFixed(1)} <Star className="inline fill-amber-500 text-amber-500" size={17} /></> : '—'}</dd>
        </div>
        <div><dt>Giao dịch xác minh</dt><dd>{profile.verifiedDeals ?? '—'}</dd></div>
        <div><dt>Món đã tặng</dt><dd>{profile.giftsGiven ?? '—'}</dd></div>
        <div><dt>Người theo dõi</dt><dd>{profile.followerCount}</dd></div>
      </dl>
    </section>
  )
}
