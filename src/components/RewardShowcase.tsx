import { useQuery } from '@tanstack/react-query'
import { ArrowUpRight, Sparkles } from 'lucide-react'
import { Link } from 'react-router'
import { rewardsApi } from '../api/rewards'
import { useAuth } from '../auth/useAuth'

export function RewardShowcase() {
  const { user } = useAuth()
  const { data } = useQuery({
    queryKey: ['rewards', 'showcase', user?.id], queryFn: rewardsApi.showcase, retry: false, refetchInterval: 60_000,
  })
  if (!data?.length) return null
  return (
    <section className="reward-showcase">
      <h2><Sparkles size={18} /> Tin được giới thiệu</h2>
      <div>{data.map((item) => (
        <Link key={item.id} data-feature={item.code === 'FEATURE'} to={'/items/' + item.id}>
          <span>{item.code === 'FEATURE' ? 'Nổi bật' : 'Đẩy tin'}</span>
          {item.title}<ArrowUpRight size={16} />
        </Link>
      ))}</div>
    </section>
  )
}
