import {
  Bike,
  BookOpen,
  Camera,
  Dumbbell,
  Gamepad2,
  Gift,
  Headphones,
  House,
  Laptop,
  Music,
  Package,
  PencilRuler,
  Shirt,
  Smartphone,
  type LucideIcon,
} from 'lucide-react'

// The backend stores a Lucide icon name per category (categories.icon_url)
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  'book-open': BookOpen,
  home: House,
  laptop: Laptop,
  shirt: Shirt,
  bike: Bike,
  smartphone: Smartphone,
  headphones: Headphones,
  camera: Camera,
  'pencil-ruler': PencilRuler,
  dumbbell: Dumbbell,
  'gamepad-2': Gamepad2,
  music: Music,
  gift: Gift,
  package: Package,
}

/** Icon names an admin can pick for a category. */
export const CATEGORY_ICON_NAMES = Object.keys(CATEGORY_ICONS)
