import { useQuery } from '@tanstack/react-query'
import { ArrowDownRight, ArrowUpRight, ChevronDown, Clock3, Crown, HeartHandshake, ShieldCheck, Trophy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { catalogApi } from '../api/endpoints'
import { leaderboardApi, type Board, type Period, type RankingEntry, type Rankings } from '../api/leaderboard'
import { useAuth } from '../auth/useAuth'
import { EmptyState, ErrorBox, Skeleton } from '../components/ui'
import { FramedAvatar } from '../components/RewardDecor'
import { errorMessage } from '../lib/errors'

const boards = {
  ACTIVE: { label: 'Thành viên tích cực', unit: 'điểm', icon: Trophy, hint: 'Xếp theo tổng điểm từ các giao dịch đã xác minh.' },
  COMMUNITY: { label: 'Đại sứ cộng đồng', unit: 'món tặng', icon: HeartHandshake, hint: 'Xếp theo số món đã tặng. Khi bằng nhau, ưu tiên người giúp được nhiều bạn hơn.' },
  TRADING: { label: 'Giao dịch nổi bật', unit: 'giao dịch', icon: ShieldCheck, hint: 'Tính cho cả hai bên khi giao dịch qua CampusFlow đã được giải ngân.' },
} as const

const dateLabel = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit' })
const updateTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit',
})

function Countdown({ end }: { end: string }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [])
  const minutes = Math.ceil((Date.parse(end) - now) / 60_000)
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor(minutes / 60) % 24
  return (
    <span className="ranking-clock">
      <Clock3 size={16} aria-hidden="true" />
      {minutes > 0 ? 'Còn ' + (days ? days + ' ngày ' : '') + hours + ' giờ ' + minutes % 60 + ' phút' : 'Đang sang kỳ mới'}
    </span>
  )
}

function Movement({ row }: { row: RankingEntry }) {
  const { change, newcomer } = row
  if (newcomer) return <span className="ranking-change">Mới</span>
  if (change === 0) return <span className="ranking-change" aria-label="Giữ hạng">—</span>
  const Icon = change > 0 ? ArrowUpRight : ArrowDownRight
  return (
    <span className="ranking-change" data-up={change > 0} aria-label={(change > 0 ? 'Tăng ' : 'Giảm ') + Math.abs(change) + ' hạng'}>
      <Icon size={15} aria-hidden="true" />{Math.abs(change)}
    </span>
  )
}

function Score({ row, board }: { row: RankingEntry; board: Board }) {
  return (
    <span className="ranking-score">
      <b>{row.score.toLocaleString('vi-VN')}</b> {boards[board].unit}
      {board === 'COMMUNITY' && <small>{row.recipients} người nhận</small>}
    </span>
  )
}

function Podium({ rows, board }: { rows: RankingEntry[]; board: Board }) {
  return (
    <ol className="ranking-podium" aria-label="Ba vị trí dẫn đầu">
      {rows.map((row) => (
        <li key={row.userId}>
          <Link to={'/users/' + row.userId}>
            <span className="podium-number" aria-hidden="true">0{row.rank}</span>
            <span className="sr-only">Hạng {row.rank}</span>
            <Movement row={row} />
            <div className="podium-portrait">
              {row.rank === 1 && row.frame !== 'GOLD' && <Crown size={29} strokeWidth={1.4} aria-hidden="true" />}
              <FramedAvatar name={row.fullName} url={row.avatarUrl} size={row.rank === 1 ? 82 : 64} frame={row.frame} />
              <b>{row.rank}</b>
            </div>
            <h2>{row.fullName}</h2>
            {row.university && <p>{row.university}</p>}
            <Score board={board} row={row} />
          </Link>
        </li>
      ))}
    </ol>
  )
}

function Results({ data, board, signedIn }: { data: Rankings; board: Board; signedIn: boolean }) {
  const { entries, me } = data
  return (
    <>
      {entries.length > 0 ? <Podium rows={entries.slice(0, 3)} board={board} /> : (
        <EmptyState icon={<Trophy size={28} />} title="Chưa có thành viên được xếp hạng"
          description="Chưa có giao dịch đủ điều kiện cho lựa chọn này. Bạn có thể xem bảng khác hoặc đổi phạm vi." />
      )}
      {signedIn && (
        <div className="ranking-personal">
          <span>Hạng của bạn</span>
          {me ? <><strong>#{me.rank}</strong><Movement row={me} /><Score row={me} board={board} /></> :
            <span>Bạn chưa có hạng trong bảng này.</span>}
        </div>
      )}
      {entries.length > 3 && (
        <ol className="ranking-rest" start={4} aria-label="Các vị trí tiếp theo">
          {entries.slice(3).map((row) => (
            <li key={row.userId}>
              <Link to={'/users/' + row.userId}>
                <b>{row.rank}</b>
                <FramedAvatar name={row.fullName} url={row.avatarUrl} size={40} frame={row.frame} />
                <span className="ranking-name">{row.fullName}<small>{row.university}</small></span>
                <Movement row={row} />
                <Score row={row} board={board} />
              </Link>
            </li>
          ))}
        </ol>
      )}
    </>
  )
}

function Rules() {
  return (
    <details className="ranking-rules">
      <summary>Cách tính điểm và trao danh hiệu <ChevronDown size={17} /></summary>
      <div>
        <ul>
          <li>Hoàn tất giao dịch đã xác minh <b>+10</b></li>
          <li>Tặng miễn phí một món đồ <b>+15</b></li>
          <li>Thanh toán qua web đã giải ngân <b>+20</b></li>
          <li>Nhận đánh giá 5 sao công khai <b>+5</b></li>
          <li>Lần đầu giao dịch với một người <b>+3</b></li>
          <li>Tặng sách hoặc giáo trình <b>+5</b></li>
        </ul>
        <div>
          <p>Điểm được cộng dồn theo ngày xác nhận bàn giao bằng mã hoặc QR. Mỗi cặp chỉ tính 3 giao dịch hợp lệ đầu tiên mỗi tuần, kể cả khi đổi vai mua và bán.</p>
          <p>Không tính giao dịch đã hủy, hoàn tiền, đang tranh chấp hoặc có kết luận bất lợi cho bên bán. Tin bị xử lý vì lừa đảo hoặc hàng giả cũng bị loại. Điểm xếp hạng được tính lại khi dữ liệu thay đổi, độc lập với điểm uy tín và Campus Points đổi thưởng.</p>
          <p>Tuần bắt đầu lúc 0 giờ thứ Hai theo giờ Việt Nam. Khi bằng thành tích, ưu tiên người đạt trước.</p>
          <p>Khung ảnh là vật phẩm thành viên đang trang bị. Số thứ hạng phản ánh bảng và kỳ bạn đang xem.</p>
          <p>Danh hiệu trên hồ sơ dựa vào tuần trước trên toàn hệ thống. Hạng nhất và Top 10 nhận Ngôi sao tuần và Thành viên nổi bật. Ba tuần liên tiếp trong Top 10 đạt Phong độ ấn tượng.</p>
          <p>Hai người dẫn đầu bảng tặng đồ và giao dịch lần lượt nhận Đại sứ cộng đồng và Nhà giao dịch xuất sắc.</p>
        </div>
      </div>
    </details>
  )
}

export function LeaderboardPage() {
  const { user } = useAuth()
  const [board, setBoard] = useState<Board>('ACTIVE')
  const [period, setPeriod] = useState<Period>('WEEK')
  const [school, setSchool] = useState('')
  const [limit, setLimit] = useState<10 | 50>(10)
  const universities = useQuery({ queryKey: ['universities'], queryFn: catalogApi.universities })
  const filters = { board, period, limit, universityId: school ? Number(school) : undefined }
  const query = useQuery({
    queryKey: ['leaderboard', user?.id ?? null, filters],
    queryFn: () => leaderboardApi.board(filters, !!user),
    refetchInterval: 300_000,
    staleTime: 30_000,
  })
  const data = query.data
  return (
    <div className="ranking-page">
      <div className="ranking-intro">
        <div>
          <h1>Bảng xếp hạng <em>cộng đồng</em></h1>
          <p>{boards[board].hint}</p>
        </div>
        {data && <div className="ranking-date">
          <span>{dateLabel.format(new Date(data.start))} – {dateLabel.format(new Date(Date.parse(data.end) - 1))}</span>
          <Countdown end={data.end} />
        </div>}
      </div>
      <div className="ranking-options" role="group" aria-label="Chọn bảng xếp hạng">
        {(Object.keys(boards) as Board[]).map((key) => {
          const { icon: Icon, label } = boards[key]
          return <button key={key} aria-pressed={board === key} onClick={() => setBoard(key)}><Icon size={17} />{label}</button>
        })}
      </div>
      <div className="ranking-filters">
        <div role="group" aria-label="Kỳ xếp hạng">
          <button aria-pressed={period === 'WEEK'} onClick={() => setPeriod('WEEK')}>Tuần này</button>
          <button aria-pressed={period === 'MONTH'} onClick={() => setPeriod('MONTH')}>Tháng này</button>
        </div>
        <select aria-label="Trường đại học" value={school} onChange={(e) => setSchool(e.target.value)}>
          <option value="">Toàn hệ thống</option>
          {universities.data?.map((u) => <option key={u.id} value={u.id}>{u.shortName} · {u.name}</option>)}
        </select>
        <select aria-label="Số vị trí" value={limit} onChange={(e) => setLimit(e.target.value === '50' ? 50 : 10)}>
          <option value="10">Top 10</option><option value="50">Top 50</option>
        </select>
      </div>
      {universities.isError && <p className="text-sm">Chưa tải được danh sách trường. <button className="underline" onClick={() => universities.refetch()}>Thử lại</button></p>}
      {query.isPending ? <Skeleton className="h-64" /> : query.isError ? (
        <div><ErrorBox message={errorMessage(query.error)} /><button className="mt-3 underline" onClick={() => query.refetch()}>Thử lại</button></div>
      ) : (
        <>
          <Results data={query.data} board={board} signedIn={!!user} />
          <div className="ranking-foot">
            <span>{query.data.total} thành viên · So với {period === 'WEEK' ? 'tuần' : 'tháng'} trước</span>
            <span>{query.data.refreshedAt ? 'Cập nhật lúc ' + updateTime.format(new Date(query.data.refreshedAt)) : 'Đang cập nhật'} · Mỗi 5 phút</span>
          </div>
        </>
      )}
      {user && !user.roles?.includes('ROLE_ADMIN') && <Link className="mt-4 inline-flex text-brand-700 underline" to="/me/rewards">Phần thưởng của tôi</Link>}
      <Rules />
    </div>
  )
}
