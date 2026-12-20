import { useQuery } from '@tanstack/react-query'
import { ArrowUpRight, Award, Crown, Flame, HeartHandshake, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router'
import { leaderboardApi, type TitleCode } from '../api/leaderboard'
import { FramedAvatar } from './RewardDecor'

const titles = {
  WEEKLY_STAR: [Crown, 'Ngôi sao tuần'],
  TOP_TEN: [Award, 'Thành viên nổi bật'],
  COMMUNITY_AMBASSADOR: [HeartHandshake, 'Đại sứ cộng đồng'],
  TOP_TRADER: [ShieldCheck, 'Nhà giao dịch xuất sắc'],
  THREE_WEEKS: [Flame, 'Phong độ ấn tượng'],
} as const

function Title({ code }: { code: TitleCode }) {
  const [Icon, text] = titles[code]
  return <span><Icon size={17} aria-hidden="true" />{text}</span>
}

export function WeeklyTitles({ userId }: { userId: number }) {
  const { data } = useQuery({
    queryKey: ['weekly-titles', userId],
    queryFn: () => leaderboardApi.titles(userId),
    staleTime: 60_000,
    refetchInterval: 300_000,
    retry: false,
  })
  if (!data?.length) return null
  return (
    <div className="weekly-titles">
      <Link to="/leaderboard">Danh hiệu tuần trước <ArrowUpRight size={15} /></Link>
      {data.map(({ code }) => <Title key={code} code={code} />)}
    </div>
  )
}

export function WeeklyHighlights() {
  const { data, isError } = useQuery({
    queryKey: ['weekly-highlights'],
    queryFn: () => leaderboardApi.board({ board: 'ACTIVE', period: 'WEEK', limit: 10 }, false),
    staleTime: 60_000,
    refetchInterval: 300_000,
    retry: false,
  })
  if (!data || isError) return null
  return (
    <section className="weekly-highlights" id="sinh-vien-noi-bat" aria-labelledby="weekly-heading">
      <div>
        <h2 className="display-title" id="weekly-heading">Sinh viên nổi bật <em>tuần này</em></h2>
        <Link to="/leaderboard">Xem bảng xếp hạng <ArrowUpRight size={17} /></Link>
      </div>
      {data.entries.length ? (
        <ol>
          {data.entries.slice(0, 3).map((row) => (
            <li key={row.userId}>
              <Link to={'/users/' + row.userId}>
                <i>0{row.rank}</i>
                <FramedAvatar name={row.fullName} url={row.avatarUrl} size={46} frame={row.frame} />
                <span><strong>{row.fullName}</strong>{row.university}</span>
                <b>{row.score} điểm</b>
              </Link>
            </li>
          ))}
        </ol>
      ) : <p>Tuần mới vừa bắt đầu. Hoàn tất giao dịch có xác nhận bàn giao để góp mặt tại đây.</p>}
    </section>
  )
}
