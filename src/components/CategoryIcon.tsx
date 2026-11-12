import { Bike, BookOpen, House, Laptop, Package, Shirt, type LucideIcon } from 'lucide-react'

// The backend stores a Lucide icon name per category (categories.icon_url)
const ICONS: Record<string, LucideIcon> = {
  'book-open': BookOpen,
  home: House,
  laptop: Laptop,
  shirt: Shirt,
  bike: Bike,
}

export function CategoryIcon({ name, size = 18, className }: { name: string | null; size?: number; className?: string }) {
  const Icon = (name && ICONS[name]) || Package
  return <Icon size={size} className={className} />
}
