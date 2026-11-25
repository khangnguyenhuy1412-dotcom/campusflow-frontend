import { Package } from 'lucide-react'
import { CATEGORY_ICONS } from '../lib/categoryIcons'

export function CategoryIcon({ name, size = 18, className }: { name: string | null; size?: number; className?: string }) {
  const Icon = (name && CATEGORY_ICONS[name]) || Package
  return <Icon size={size} className={className} />
}
