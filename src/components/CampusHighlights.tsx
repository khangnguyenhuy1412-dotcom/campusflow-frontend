import type { MouseEvent } from 'react'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import type { CampusTopic } from './campusTopics'

function focusListings(event: MouseEvent<HTMLAnchorElement>) {
  // Category links change only the query, so the pathname-based scroll reset may not run.
  if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) {
    window.scrollTo(0, 0)
    document.getElementById('tin-moi')?.focus({ preventScroll: true })
  }
}

export function CampusTopics({ topics }: { topics: CampusTopic[] }) {
  return (
    <section id="theo-chu-de" className="campus-topics" aria-labelledby="topics-heading" tabIndex={-1}>
      <div className="topic-heading flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <h2 id="topics-heading" className="display-title">Một ngày <em>sinh viên</em></h2>
        <div className="flex flex-wrap gap-x-6 text-sm font-medium text-brand-700">
          <Link to="/?type=GIVEAWAY" onClick={focusListings}>Góc 0 đồng <ArrowUpRight size={16} aria-hidden /></Link>
          <Link to="/?maxPrice=100000" onClick={focusListings}>Đến 100.000 ₫ <ArrowUpRight size={16} aria-hidden /></Link>
        </div>
      </div>
      <div className="topic-gallery">
        {topics.map(({ category, title, image }) => (
          <Link
            key={category.id}
            to={'/?categoryId=' + category.id}
            className="campus-topic"
            onClick={focusListings}
          >
            <span className="topic-image">
              <img src={image} loading="lazy" decoding="async" width="768" height="768" alt="" />
            </span>
            <span className="topic-label">
              <span className="display-title">{title}</span>
              <span className="text-slate-600">{category.name}</span>
            </span>
            <ArrowUpRight size={23} strokeWidth={1.5} aria-hidden />
          </Link>
        ))}
      </div>
      <p className="topic-wanted">
        Chưa thấy món bạn cần?
        <Link to="/wanted">Đăng tin tìm đồ <ArrowRight size={16} aria-hidden /></Link>
      </p>
    </section>
  )
}

export function CampusStory() {
  return (
    <section id="ve-campusflow" className="campus-story" aria-labelledby="story-heading" tabIndex={-1}>
      <img
        src="/campus-handover.webp"
        alt="Hai sinh viên trao lại sách dưới tán cây trong sân trường"
        width="1200"
        height="800"
        loading="lazy"
        decoding="async"
      />
      <div>
        <p className="market-eyebrow">Về CampusFlow</p>
        <h2 id="story-heading" className="display-title">Hết môn rồi, <em>sách đi đâu?</em></h2>
        <p className="story-copy">
          Cuốn giáo trình bạn vừa học xong có thể là cuốn một bạn khóa dưới đang tìm.
          Trên CampusFlow, sinh viên có thể bán lại, trao đổi hoặc tặng nhau những món đồ còn dùng tốt,
          rồi hẹn gặp ngay trong trường.
        </p>
        <Link to="/items/new" className="story-action">Đăng món đồ của bạn <ArrowRight size={18} aria-hidden /></Link>
      </div>
    </section>
  )
}
