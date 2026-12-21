/**
 * Original dekorativ illyustratsiya: lenta bilan badiiy gimnastika siluetı.
 * Butunlay chizmadan yaratilgan (hech qanday tashqi rasm ishlatilmagan).
 */
export default function GymnastArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 300" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ribbonG" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#99f6e4" />
          <stop offset="45%" stopColor="#2dd4bf" />
          <stop offset="100%" stopColor="#06b6d4" />
        </linearGradient>
        <linearGradient id="bodyG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#c7d6ff" />
        </linearGradient>
        <radialGradient id="glowG" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.30" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx="130" cy="140" r="118" fill="url(#glowG)" />

      {/* Lenta — erkin oqayotgan spiral */}
      <path
        d="M188 52 C 232 90, 148 106, 184 152 C 212 188, 118 192, 148 234
           C 168 262, 94 264, 72 242"
        fill="none"
        stroke="url(#ribbonG)"
        strokeWidth="9"
        strokeLinecap="round"
        opacity="0.95"
      />
      <path
        d="M188 52 C 232 90, 148 106, 184 152 C 212 188, 118 192, 148 234"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.45"
      />

      {/* Gavda — stilizatsiya qilingan egilgan siluet */}
      <g fill="url(#bodyG)">
        {/* Bosh */}
        <circle cx="96" cy="74" r="15" />
        {/* Tana */}
        <path d="M96 90 C 110 98, 118 120, 112 146 C 108 164, 96 176, 84 180
                 C 74 183, 66 176, 70 166 C 76 150, 84 126, 84 104 Z" />
        {/* Yuqoriga cho'zilgan qo'l (lentani ushlagan) */}
        <path d="M108 100 C 134 88, 162 68, 184 50 C 190 45, 196 50, 192 57
                 C 170 80, 140 102, 114 114 Z" />
        {/* Ikkinchi qo'l — yon tomonga */}
        <path d="M92 104 C 72 110, 56 124, 44 140 C 39 147, 46 154, 53 149
                 C 66 136, 80 126, 98 120 Z" />
        {/* Ko'tarilgan oyoq */}
        <path d="M86 176 C 104 190, 128 206, 152 212 C 160 214, 160 224, 151 223
                 C 122 219, 94 203, 76 188 Z" />
        {/* Tayanch oyoq */}
        <path d="M80 178 C 76 202, 70 228, 62 252 C 59 261, 68 266, 72 258
                 C 83 234, 91 206, 94 184 Z" />
      </g>

      {/* Oyoq uchi */}
      <ellipse cx="68" cy="262" rx="11" ry="4.5" fill="#ffffff" opacity="0.85" />
      <ellipse cx="156" cy="221" rx="9" ry="4" fill="#ffffff" opacity="0.85" />

      {/* Yulduzchalar */}
      <g fill="#ffffff" opacity="0.7">
        <circle cx="38" cy="66" r="2.6" />
        <circle cx="222" cy="196" r="3.2" />
        <circle cx="206" cy="112" r="2" />
        <circle cx="52" cy="206" r="2.2" />
      </g>
    </svg>
  )
}
