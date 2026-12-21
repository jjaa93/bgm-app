import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'

/* ── Sarlavha paneli ─────────────────────────────────────── */

export function TopBar({
  title, back, right, subtitle,
}: {
  title: string
  back?: boolean
  right?: ReactNode
  subtitle?: string
}) {
  const nav = useNavigate()
  return (
    <header
      className="sticky top-0 z-30 bg-brand-700 text-white"
      style={{ paddingTop: 'var(--safe-top)' }}
    >
      <div className="flex items-center gap-2 px-3 h-14">
        {back && (
          <button
            onClick={() => nav(-1)}
            aria-label="Orqaga"
            className="p-2 -ml-1 rounded-lg hover:bg-white/10 active:bg-white/20"
          >
            <ChevronLeft size={22} />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="font-semibold leading-tight truncate">{title}</h1>
          {subtitle && <p className="text-[11px] text-brand-200 truncate">{subtitle}</p>}
        </div>
        {right}
      </div>
    </header>
  )
}

/* ── Karta ───────────────────────────────────────────────── */

export function Card({
  children, className = '', onClick,
}: { children: ReactNode; className?: string; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      className={`card p-4 ${onClick ? 'cursor-pointer active:scale-[0.99] transition' : ''} ${className}`}
    >
      {children}
    </div>
  )
}

export function SectionTitle({
  children, action,
}: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-2 mt-1">
      <h2 className="text-sm font-bold text-slate-700">{children}</h2>
      {action}
    </div>
  )
}

/* ── Statistika katakchasi ───────────────────────────────── */

export function StatTile({
  icon, label, value, unit, hint, tone = 'default',
}: {
  icon?: ReactNode
  label: string
  value: ReactNode
  unit?: string
  hint?: string
  tone?: 'default' | 'good' | 'warn' | 'bad'
}) {
  const tones = {
    default: 'bg-white',
    good: 'bg-emerald-50',
    warn: 'bg-amber-50',
    bad: 'bg-rose-50',
  }
  return (
    <div className={`${tones[tone]} rounded-2xl p-3.5 shadow-card`}>
      <div className="flex items-center gap-1.5 text-slate-500 mb-1.5">
        {icon}
        <span className="text-[11px] font-medium leading-tight">{label}</span>
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-xl font-bold tnum text-slate-900">{value}</span>
        {unit && <span className="text-[11px] text-slate-500 font-medium">{unit}</span>}
      </div>
      {hint && <p className="text-[11px] text-slate-500 mt-0.5">{hint}</p>}
    </div>
  )
}

/* ── Belgi (badge) ───────────────────────────────────────── */

export function Badge({
  children, color, bg, className = '',
}: { children: ReactNode; color: string; bg: string; className?: string }) {
  return (
    <span className={`chip ${className}`} style={{ color, background: bg }}>
      {children}
    </span>
  )
}

/* ── Segmentli tanlov ────────────────────────────────────── */

export function Segmented<T extends string>({
  options, value, onChange,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div className="flex gap-1 bg-slate-100 rounded-xl p-1">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`seg ${value === o.value ? 'seg-on' : 'seg-off'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/* ── Doiraviy ko'rsatkich (gauge) ────────────────────────── */

export function Gauge({
  value, label, color = '#db2777', size = 82,
}: { value: number; label: string; color?: string; size?: number }) {
  const r = (size - 10) / 2
  const c = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e2e8f0" strokeWidth={8} />
          <circle
            cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={8}
            strokeDasharray={c} strokeDashoffset={c - (c * pct) / 100} strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.6s ease' }}
          />
        </svg>
        <div className="absolute inset-0 grid place-items-center">
          <span className="text-base font-bold tnum" style={{ color }}>{Math.round(pct)}%</span>
        </div>
      </div>
      <span className="text-[11px] text-slate-600 font-medium text-center leading-tight">{label}</span>
    </div>
  )
}

/* ── Avatar ──────────────────────────────────────────────── */

export function Avatar({
  initials, color, size = 44,
}: { initials: string; color: string; size?: number }) {
  return (
    <div
      className="rounded-full grid place-items-center font-bold text-white shrink-0"
      style={{ width: size, height: size, background: color, fontSize: size * 0.36 }}
    >
      {initials}
    </div>
  )
}

/* ── Ball tanlagich (1–5) ────────────────────────────────── */

export function ScorePicker({
  value, onChange, labels,
}: {
  value: number
  onChange: (v: number) => void
  labels?: string[]
}) {
  return (
    <div className="flex gap-1.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          onClick={() => onChange(n)}
          title={labels?.[n - 1]}
          className={`flex-1 h-11 rounded-xl text-sm font-bold transition border
            ${value === n
              ? 'bg-brand-700 text-white border-brand-700 shadow-sm'
              : 'bg-white text-slate-600 border-slate-200 hover:border-brand-300'}`}
        >
          {n}
        </button>
      ))}
    </div>
  )
}

/* ── Bo'sh holat ─────────────────────────────────────────── */

export function Empty({ text, icon }: { text: string; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-slate-400 gap-2">
      {icon}
      <p className="text-sm text-center px-8">{text}</p>
    </div>
  )
}
