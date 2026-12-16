import type { Category } from '../api/types'

const TOPICS = [
  { slug: 'phuong-tien-di-chuyen', title: 'Đường đến lớp', image: '/campus-ride.webp' },
  { slug: 'giao-trinh-sach', title: 'Trên giảng đường', image: '/campus-books.webp' },
  { slug: 'do-gia-dung-phong-tro', title: 'Về phòng trọ', image: '/campus-room.webp' },
]

/** The illustrations are editorial. Link only to categories that still exist in the catalog. */
export function getCampusTopics(categories: Category[] = []) {
  return TOPICS.flatMap((topic) => {
    const category = categories.find(({ slug }) => slug === topic.slug)
    return category ? [{ ...topic, category }] : []
  })
}

export type CampusTopic = ReturnType<typeof getCampusTopics>[number]
