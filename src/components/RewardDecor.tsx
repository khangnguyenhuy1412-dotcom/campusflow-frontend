import { useId, type CSSProperties } from 'react'
import { isFrameCode, type BadgeCode, type FrameCode, type ThemeCode } from '../lib/rewardDecor'
import { Avatar } from './ui'

function FrameOrnament({ frame, compact }: { frame: FrameCode; compact: boolean }) {
  const uid = useId().replace(/:/g, '')
  switch (frame) {
    case 'GOLD':
      return (
        <svg className="rf-ornament" viewBox="0 0 140 140" fill="none" aria-hidden="true">
          <g className="rf-orbit-slow">
            <circle cx="70" cy="70" r="59" stroke="#d4a039" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.85" />
          </g>
          {/* Royal Gold Crown with Ruby (Concept 1 + 2) */}
          <g transform="translate(46, -2)">
            <path d="M4 21 L9 6 L18 14 L24 2 L30 14 L39 6 L44 21 Z" fill={`url(#${uid}-g)`} stroke="#78350f" strokeWidth="1.2" strokeLinejoin="round" />
            <rect x="4" y="20" width="40" height="4.5" rx="2" fill="#eab308" stroke="#78350f" strokeWidth="1" />
            <circle cx="24" cy="2" r="2.4" fill="#fef08a" />
            <circle cx="9" cy="6" r="1.9" fill="#fef08a" />
            <circle cx="39" cy="6" r="1.9" fill="#fef08a" />
            <circle cx="24" cy="15" r="2.3" fill="#dc2626" />
          </g>
          {/* Fine-line Academic Gold Laurel Wreath */}
          <g className="rf-sway">
            <path d="M27 108 C11 88, 11 54, 27 34" stroke="#b58938" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M19 92 Q9 86 16 78 M16 77 Q7 71 15 63 M18 62 Q10 56 18 48 M23 48 Q16 42 24 36" stroke="#fde047" strokeWidth="2.1" strokeLinecap="round" />
            <path d="M113 108 C129 88, 129 54, 113 34" stroke="#b58938" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M121 92 Q131 86 124 78 M124 77 Q133 71 125 63 M122 62 Q130 56 122 48 M117 48 Q124 42 116 36" stroke="#fde047" strokeWidth="2.1" strokeLinecap="round" />
          </g>
          {/* Crimson Ex-Libris Wax Seal "I" */}
          {!compact && (
            <g className="rf-wax" transform="translate(70, 123)">
              <circle r="11" fill="#991b1b" stroke="#fde68a" strokeWidth="1.3" />
              <circle r="8" fill="none" stroke="#f59e0b" strokeWidth="0.9" strokeDasharray="2 1.5" />
              <text x="0" y="3.5" textAnchor="middle" fill="#fef3c7" fontFamily="Georgia,serif" fontSize="9.5" fontWeight="700">I</text>
            </g>
          )}
          <path className="rf-sparkle" style={{ '--dur': '2.2s', '--delay': '0s' } as CSSProperties} d="M116 20 L118 25.5 L123.5 27.5 L118 29.5 L116 35 L114 29.5 L108.5 27.5 L114 25.5 Z" fill="#fef08a" />
          <path className="rf-sparkle" style={{ '--dur': '2.8s', '--delay': '0.9s' } as CSSProperties} d="M24 22 L25.6 26 L29.5 27.5 L25.6 29 L24 33 L22.4 29 L18.5 27.5 L22.4 26 Z" fill="#fde047" />
          <defs>
            <linearGradient id={`${uid}-g`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="52%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#a16207" />
            </linearGradient>
          </defs>
        </svg>
      )

    case 'SILVER':
      return (
        <svg className="rf-ornament" viewBox="0 0 140 140" fill="none" aria-hidden="true">
          {/* Rotating Astrolabe Celestial Compass */}
          <g className="rf-orbit-slow">
            <circle cx="70" cy="70" r="60" stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="1.5 4.5" />
            <polygon points="70,4 73.5,16 70,13 66.5,16" fill="#e2e8f0" stroke="#475569" strokeWidth="0.9" />
            <polygon points="70,136 73.5,124 70,127 66.5,124" fill="#cbd5e1" stroke="#475569" strokeWidth="0.8" />
            <polygon points="4,70 16,66.5 13,70 16,73.5" fill="#cbd5e1" stroke="#475569" strokeWidth="0.8" />
            <polygon points="136,70 124,66.5 127,70 124,73.5" fill="#cbd5e1" stroke="#475569" strokeWidth="0.8" />
          </g>
          {/* Crescent Moon & Moonlight Star */}
          <path d="M77 6 A9 9 0 1 0 77 23 A6.8 6.8 0 1 1 77 6 Z" fill="#f8fafc" stroke="#475569" strokeWidth="1.1" />
          <path className="rf-sparkle" style={{ '--dur': '2.4s', '--delay': '0.2s' } as CSSProperties} d="M112 24 L114 29 L119 31 L114 33 L112 38 L110 33 L105 31 L110 29 Z" fill="#f8fafc" />
          <circle className="rf-sparkle" style={{ '--dur': '3s', '--delay': '1.1s' } as CSSProperties} cx="26" cy="110" r="2.5" fill="#e2e8f0" />
        </svg>
      )

    case 'BRONZE':
      return (
        <svg className="rf-ornament" viewBox="0 0 140 140" fill="none" aria-hidden="true">
          {/* Octagonal Vintage Brass Bookplate */}
          <polygon points="46,12 94,12 128,46 128,94 94,128 46,128 12,94 12,46" stroke={`url(#${uid}-b)`} strokeWidth="2.8" fill="none" strokeLinejoin="round" />
          <polygon points="49,17 91,17 123,49 123,91 91,123 49,123 17,91 17,49" stroke="#d97706" strokeWidth="0.9" strokeDasharray="3 2.5" opacity="0.85" />
          {/* 4 Corner Brass Rivets */}
          <circle cx="46" cy="12" r="2.8" fill="#9a4a24" stroke="#fde6c4" strokeWidth="1" />
          <circle cx="94" cy="12" r="2.8" fill="#9a4a24" stroke="#fde6c4" strokeWidth="1" />
          <circle cx="46" cy="128" r="2.8" fill="#9a4a24" stroke="#fde6c4" strokeWidth="1" />
          <circle cx="94" cy="128" r="2.8" fill="#9a4a24" stroke="#fde6c4" strokeWidth="1" />
          {!compact && <polygon points="70,115 77,123 70,131 63,123" fill="#f59e0b" stroke="#78350f" strokeWidth="1.2" />}
          <defs>
            <linearGradient id={`${uid}-b`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde6c4" />
              <stop offset="50%" stopColor="#c27849" />
              <stop offset="100%" stopColor="#7c3a1a" />
            </linearGradient>
          </defs>
        </svg>
      )

    case 'RISING':
      return (
        <svg className="rf-ornament" viewBox="0 0 140 140" fill="none" aria-hidden="true">
          <circle cx="70" cy="70" r="59" stroke="#d8b4fe" strokeWidth="1.1" opacity="0.85" />
          {/* Pressed Botanical Blossoms + Twinkling Stars */}
          <g className="rf-sway">
            <path d="M100 24 Q118 42 121 68" stroke="#7e22ce" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="108" cy="31" r="4.8" fill="#f3e8ff" stroke="#9333ea" strokeWidth="1.1" />
            <circle cx="108" cy="31" r="1.6" fill="#f59e0b" />
            <circle cx="118" cy="46" r="5.2" fill="#fce7f3" stroke="#be185d" strokeWidth="1.1" />
            <circle cx="118" cy="46" r="1.7" fill="#f59e0b" />
            <ellipse cx="120" cy="60" rx="4.6" ry="2.2" transform="rotate(-30 120 60)" fill="#86efac" stroke="#166534" strokeWidth="0.9" />
            <path d="M40 116 Q22 98 19 72" stroke="#7e22ce" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="30" cy="108" r="4.8" fill="#fce7f3" stroke="#be185d" strokeWidth="1.1" />
            <circle cx="30" cy="108" r="1.6" fill="#f59e0b" />
          </g>
          <path className="rf-sparkle" style={{ '--dur': '1.9s', '--delay': '0s' } as CSSProperties} d="M26 24 L28.5 30 L34.5 32.5 L28.5 35 L26 41 L23.5 35 L17.5 32.5 L23.5 30 Z" fill="#f0abfc" />
          <path className="rf-sparkle" style={{ '--dur': '2.5s', '--delay': '0.8s' } as CSSProperties} d="M114 96 L115.8 100.2 L120 102 L115.8 103.8 L114 108 L112.2 103.8 L108 102 L112.2 100.2 Z" fill="#f9a8d4" />
        </svg>
      )

    case 'STREAK':
      return (
        <svg className="rf-ornament" viewBox="0 0 140 140" fill="none" aria-hidden="true">
          {/* Woodcut Sunburst Rays */}
          <g className="rf-orbit-slow">
            <circle cx="70" cy="70" r="59.5" stroke="#ea580c" strokeWidth="1.6" strokeDasharray="2 6" />
            <path d="M70 5 L70 13 M70 127 L70 135 M5 70 L13 70 M127 70 L135 70 M23 23 L29 29 M111 111 L117 117 M117 23 L111 29 M29 111 L23 117" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" />
          </g>
          {/* Animated Flame Crest Top */}
          <g className="rf-sway">
            <path d="M70 -1 C77 8, 82 14, 78 22 C75 27, 65 27, 62 22 C58 14, 63 9, 65 6 C65 11, 69 10, 70 -1 Z" fill={`url(#${uid}-f)`} stroke="#9a3412" strokeWidth="1.1" />
            <path d="M70 9 C73.5 14, 74.5 18, 70 22 C65.5 18, 66.5 14, 70 9 Z" fill="#fef08a" />
          </g>
          {/* Floating Embers */}
          <circle className="rf-ember" style={{ '--dur': '2s', '--delay': '0s' } as CSSProperties} cx="20" cy="46" r="2.8" fill="#fb923c" />
          <circle className="rf-ember" style={{ '--dur': '2.4s', '--delay': '0.7s' } as CSSProperties} cx="120" cy="50" r="2.5" fill="#facc15" />
          <circle className="rf-ember" style={{ '--dur': '2.1s', '--delay': '1.2s' } as CSSProperties} cx="18" cy="84" r="2.2" fill="#ef4444" />
          {/* Roman III Wax Seal */}
          {!compact && (
            <g className="rf-wax" transform="translate(70, 123)">
              <circle r="12" fill="#814b2d" stroke="#fde68a" strokeWidth="1.4" />
              <circle r="9" fill="none" stroke="#f59e0b" strokeWidth="0.9" />
              <text x="0" y="3.5" textAnchor="middle" fill="#fffbeb" fontFamily="Georgia,serif" fontSize="9.5" fontWeight="700">III</text>
            </g>
          )}
          <defs>
            <linearGradient id={`${uid}-f`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="52%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#dc2626" />
            </linearGradient>
          </defs>
        </svg>
      )

    case 'GREEN':
      return (
        <svg className="rf-ornament" viewBox="0 0 140 140" fill="none" aria-hidden="true">
          <circle cx="70" cy="70" r="58.5" stroke="#86efac" strokeWidth="1" strokeDasharray="4 3" opacity="0.85" />
          {/* Herbarium Botanical Wreath */}
          <g className="rf-sway">
            <path d="M32 112 C9 90, 10 48, 34 26" stroke="#15803d" strokeWidth="2" strokeLinecap="round" />
            <ellipse cx="17" cy="86" rx="8" ry="3.8" transform="rotate(-40 17 86)" fill="#4ade80" stroke="#14532d" strokeWidth="1" />
            <ellipse cx="14" cy="65" rx="8.5" ry="3.8" transform="rotate(-12 14 65)" fill="#22c55e" stroke="#14532d" strokeWidth="1" />
            <ellipse cx="21" cy="44" rx="7.5" ry="3.5" transform="rotate(20 21 44)" fill="#bbf7d0" stroke="#14532d" strokeWidth="1" />
            <path d="M108 112 C131 90, 130 48, 106 26" stroke="#15803d" strokeWidth="2" strokeLinecap="round" />
            <ellipse cx="123" cy="86" rx="8" ry="3.8" transform="rotate(40 123 86)" fill="#4ade80" stroke="#14532d" strokeWidth="1" />
            <ellipse cx="126" cy="65" rx="8.5" ry="3.8" transform="rotate(12 126 65)" fill="#22c55e" stroke="#14532d" strokeWidth="1" />
            <ellipse cx="119" cy="44" rx="7.5" ry="3.5" transform="rotate(-20 119 44)" fill="#bbf7d0" stroke="#14532d" strokeWidth="1" />
          </g>
          {/* Sprout Top */}
          <path d="M70 19 C69 10, 60 7, 55 11 C58 17, 65 18, 70 19 Z M70 19 C71 10, 80 7, 85 11 C82 17, 75 18, 70 19 Z" fill="#22c55e" stroke="#14532d" strokeWidth="1.1" />
          <circle className="rf-sparkle" style={{ '--dur': '2.6s', '--delay': '0.3s' } as CSSProperties} cx="70" cy="7" r="2.5" fill="#bbf7d0" />
        </svg>
      )

    case 'DIAMOND':
      return (
        <svg className="rf-ornament" viewBox="0 0 140 140" fill="none" aria-hidden="true">
          {/* Art Deco Counter-Rotating Filigree */}
          <g className="rf-orbit-rev">
            <rect x="27" y="27" width="86" height="86" transform="rotate(45 70 70)" stroke="#d4af37" strokeWidth="1.3" opacity="0.88" />
            <rect x="27" y="27" width="86" height="86" stroke="#67e8f9" strokeWidth="1.1" opacity="0.6" />
          </g>
          {/* Faceted Diamond Gem Top */}
          <g transform="translate(57, 1)">
            <polygon points="13,1 24,10 13,24 2,10" fill={`url(#${uid}-d)`} stroke="#0369a1" strokeWidth="1.2" strokeLinejoin="round" />
            <polyline points="2,10 24,10" stroke="#ffffff" strokeWidth="1" />
            <polyline points="13,1 9,10 13,24 17,10 13,1" stroke="#e0f2fe" strokeWidth="0.9" />
          </g>
          <path className="rf-sparkle" style={{ '--dur': '1.8s', '--delay': '0s' } as CSSProperties} d="M114 20 L116.5 26 L122.5 28.5 L116.5 31 L114 37 L111.5 31 L105.5 28.5 L111.5 26 Z" fill="#ffffff" />
          <path className="rf-sparkle" style={{ '--dur': '2.4s', '--delay': '0.9s' } as CSSProperties} d="M24 100 L26 104.5 L30.5 106.5 L26 108.5 L24 113 L22 108.5 L17.5 106.5 L22 104.5 Z" fill="#67e8f9" />
          <defs>
            <linearGradient id={`${uid}-d`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor="#67e8f9" />
              <stop offset="100%" stopColor="#818cf8" />
            </linearGradient>
          </defs>
        </svg>
      )

    case 'OCEAN':
      return (
        <svg className="rf-ornament" viewBox="0 0 140 140" fill="none" aria-hidden="true">
          <circle cx="70" cy="70" r="59" stroke="#7dd3fc" strokeWidth="1.1" strokeDasharray="6 3" opacity="0.85" />
          {/* Seigaiha Wave Emblem Bottom */}
          {!compact && (
            <g transform="translate(36, 105)">
              <path d="M4 18 A16 16 0 0 1 36 18" stroke="#0369a1" strokeWidth="1.8" fill="#e0f2fe" />
              <path d="M10 18 A10 10 0 0 1 30 18" stroke="#0284c7" strokeWidth="1.3" fill="none" />
              <path d="M32 18 A16 16 0 0 1 64 18" stroke="#0369a1" strokeWidth="1.8" fill="#e0f2fe" />
              <path d="M38 18 A10 10 0 0 1 58 18" stroke="#0284c7" strokeWidth="1.3" fill="none" />
              <path d="M18 22 A16 16 0 0 1 50 22" stroke="#1e3a8a" strokeWidth="2" fill="#bae6fd" />
              <path d="M24 22 A10 10 0 0 1 44 22" stroke="#0369a1" strokeWidth="1.3" fill="none" />
            </g>
          )}
          <circle className="rf-ember" style={{ '--dur': '2.6s', '--delay': '0s' } as CSSProperties} cx="19" cy="56" r="3" stroke="#bae6fd" strokeWidth="1.3" fill="rgba(186,230,253,0.45)" />
          <circle className="rf-ember" style={{ '--dur': '3.1s', '--delay': '0.8s' } as CSSProperties} cx="121" cy="48" r="2.6" stroke="#bae6fd" strokeWidth="1.3" fill="rgba(186,230,253,0.45)" />
        </svg>
      )
  }
}

export function FramedAvatar({
  name,
  url,
  size,
  frame,
  className = '',
}: {
  name: string
  url: string | null
  size: number
  frame?: string | null
  className?: string
}) {
  if (!isFrameCode(frame)) return <Avatar name={name} url={url} size={size} className={className} />
  const compact = size <= 48
  const outer = Math.round(size * (compact ? 1.24 : 1.28))
  return (
    <div
      className={`rf-wrap rf-${frame}`}
      data-frame={frame}
      data-compact={compact ? 'true' : undefined}
      style={{ '--rf-outer': `${outer}px`, '--rf-core': `${size}px` } as CSSProperties}
    >
      <div className="rf-aura" aria-hidden="true" />
      <div className="rf-ring" aria-hidden="true" />
      <Avatar name={name} url={url} size={size} className={`rf-core ${className}`} />
      <FrameOrnament frame={frame} compact={compact} />
    </div>
  )
}

export function ThemeBanner({ theme, className = '' }: { theme: ThemeCode; className?: string }) {
  const uid = useId().replace(/:/g, '')
  if (theme === 'FOREST') {
    return (
      <div className={`rt-banner rt-FOREST ${className}`} aria-hidden="true">
        <svg className="rt-svg" viewBox="0 0 680 180" preserveAspectRatio="xMidYMid slice">
          <defs>
            <filter id={`${uid}-s`} x="-10%" y="-10%" width="120%" height="130%">
              <feDropShadow dx="0" dy="-4" stdDeviation="4" floodColor="#04100d" floodOpacity="0.45" />
            </filter>
            <radialGradient id={`${uid}-m`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#fde68a" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="80" cy="26" r="1.4" fill="#fef9c3" opacity="0.8" />
          <circle cx="170" cy="18" r="1.1" fill="#e0f2fe" opacity="0.7" />
          <circle cx="290" cy="30" r="1.5" fill="#fef9c3" opacity="0.85" />
          <circle cx="380" cy="16" r="1.2" fill="#ffffff" opacity="0.6" />
          <circle cx="615" cy="28" r="1.5" fill="#fef9c3" opacity="0.8" />
          <circle cx="454" cy="65" r="54" fill={`url(#${uid}-m)`} />
          <circle cx="454" cy="65" r="22" fill="#fffbeb" />
          <path d="M0 120 Q130 82 280 112 T540 94 T680 110 L680 180 L0 180 Z" fill="#2c5e4e" filter={`url(#${uid}-s)`} />
          <g fill="#1d4438" filter={`url(#${uid}-s)`}>
            <polygon points="48,58 30,92 38,92 22,126 32,126 16,162 80,162 64,126 74,126 58,92 66,92" />
            <polygon points="108,74 92,104 99,104 86,134 94,134 80,164 136,164 122,134 130,134 117,104 124,104" />
            <polygon points="182,66 165,98 173,98 158,132 167,132 150,166 214,166 197,132 206,132 191,98 199,98" />
            <polygon points="348,72 332,104 340,104 326,136 334,136 320,166 376,166 362,136 370,136 356,104 364,104" />
            <polygon points="424,56 404,92 414,92 396,128 407,128 388,166 460,166 441,128 452,128 434,92 444,92" />
            <polygon points="596,62 578,96 586,96 570,130 580,130 564,166 628,166 612,130 622,130 606,96 614,96" />
            <path d="M0 148 Q220 126 440 144 T680 136 L680 180 L0 180 Z" />
          </g>
          <g className="rt-mist">
            <ellipse cx="220" cy="134" rx="180" ry="18" fill="#d1fae5" opacity="0.22" />
            <ellipse cx="480" cy="128" rx="190" ry="20" fill="#ecfdf5" opacity="0.2" />
          </g>
          <g transform="translate(254, 118)" filter={`url(#${uid}-s)`}>
            <polygon points="0,18 22,2 44,18" fill="#132b23" />
            <rect x="6" y="18" width="32" height="26" fill="#173329" />
            <rect x="16" y="24" width="12" height="10" rx="1.5" fill="#fde047" />
            <line x1="22" y1="24" x2="22" y2="34" stroke="#92400e" strokeWidth="1" />
            <line x1="16" y1="29" x2="28" y2="29" stroke="#92400e" strokeWidth="1" />
          </g>
          <g fill="#0c2019" filter={`url(#${uid}-s)`}>
            <polygon points="18,46 -4,94 8,94 -12,140 2,140 -16,180 52,180 34,140 48,140 28,94 40,94" />
            <polygon points="142,88 124,122 132,122 116,154 125,154 110,180 174,180 159,154 168,154 152,122 160,122" />
            <polygon points="486,80 466,118 475,118 456,152 466,152 450,180 522,180 506,152 516,152 497,118 506,118" />
            <polygon points="652,44 630,92 642,92 622,138 636,138 618,180 686,180 668,138 682,138 662,92 674,92" />
            <path d="M0 162 Q170 144 350 160 T680 152 L680 180 L0 180 Z" />
          </g>
        </svg>
        <span className="rt-firefly" style={{ left: '22%', top: '62%', '--dur': '4.1s', '--delay': '0s' } as CSSProperties} />
        <span className="rt-firefly" style={{ left: '41%', top: '50%', '--dur': '5s', '--delay': '1.2s' } as CSSProperties} />
        <span className="rt-firefly" style={{ left: '60%', top: '58%', '--dur': '4.4s', '--delay': '0.5s' } as CSSProperties} />
        <span className="rt-firefly" style={{ left: '78%', top: '46%', '--dur': '4.9s', '--delay': '1.6s' } as CSSProperties} />
      </div>
    )
  }

  return (
    <div className={`rt-banner rt-DAWN ${className}`} aria-hidden="true">
      <svg className="rt-svg" viewBox="0 0 680 180" preserveAspectRatio="xMidYMid slice">
        <defs>
          <filter id={`${uid}-d`} x="-10%" y="-10%" width="120%" height="130%">
            <feDropShadow dx="0" dy="-3" stdDeviation="4" floodColor="#451a12" floodOpacity="0.35" />
          </filter>
          <radialGradient id={`${uid}-h`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#fde68a" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#fb923c" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g className="rt-mist" fill="#ffedd5" opacity="0.65">
          <path d="M70 50 Q84 34 104 42 Q122 28 144 42 Q160 44 156 56 L66 56 Q62 54 70 50 Z" />
          <path d="M510 40 Q524 26 544 34 Q562 24 580 38 Q594 42 588 50 L506 50 Z" />
        </g>
        <circle cx="385" cy="116" r="78" fill={`url(#${uid}-h)`} />
        <circle cx="385" cy="116" r="36" fill="#fffbeb" />
        <g className="rt-birds" stroke="#5c241d" strokeWidth="1.8" strokeLinecap="round" fill="none">
          <path d="M238 46 Q244 40 250 46 Q256 40 262 46" />
          <path d="M268 34 Q273 29 278 34 Q283 29 288 34" />
          <path d="M286 52 Q290 48 294 52 Q298 48 302 52" />
        </g>
        <path d="M0 124 Q140 86 285 118 T540 96 T680 118 L680 180 L0 180 Z" fill="#c25e4a" filter={`url(#${uid}-d)`} />
        <path d="M0 142 Q180 106 370 136 T680 122 L680 180 L0 180 Z" fill="#8f3b2e" filter={`url(#${uid}-d)`} />
        <path d="M0 160 Q220 132 450 156 T680 146 L680 180 L0 180 Z" fill="#59221a" filter={`url(#${uid}-d)`} />
      </svg>
    </div>
  )
}

export function RewardTitleBadge({ code }: { code: BadgeCode }) {
  return (
    <span className={`rb-pill rb-${code}`}>
      {code === 'LEAF' ? '✦ Người trao xanh' : '✦ Phong độ ấn tượng'}
    </span>
  )
}
