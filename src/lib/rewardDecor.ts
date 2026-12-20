export const FRAME_CODES = ['GOLD', 'SILVER', 'BRONZE', 'RISING', 'STREAK', 'GREEN', 'DIAMOND', 'OCEAN'] as const
export const THEME_CODES = ['FOREST', 'DAWN'] as const
export const BADGE_CODES = ['LEAF', 'STAR'] as const

export type FrameCode = (typeof FRAME_CODES)[number]
export type ThemeCode = (typeof THEME_CODES)[number]
export type BadgeCode = (typeof BADGE_CODES)[number]

export function isFrameCode(code?: string | null): code is FrameCode {
  return !!code && (FRAME_CODES as readonly string[]).includes(code)
}

export function pickFrame(codes?: string[] | null): FrameCode | null {
  return codes?.find((c): c is FrameCode => isFrameCode(c)) ?? null
}

export function pickTheme(codes?: string[] | null): ThemeCode | null {
  return codes?.find((c): c is ThemeCode => (THEME_CODES as readonly string[]).includes(c)) ?? null
}

export function pickBadges(codes?: string[] | null): BadgeCode[] {
  if (!codes?.length) return []
  return BADGE_CODES.filter((code) => codes.includes(code))
}
