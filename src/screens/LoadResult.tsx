import { useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { CheckCircle2, AlertTriangle, Info, ArrowRight, Stethoscope } from 'lucide-react'
import { useStore } from '../store'
import { TopBar, Card, Badge, SectionTitle, Empty } from '../components/ui'
import {
  evaluateInContext, calcSRPE, weights, fmtDate, zones,
} from '../lib/model'

const COMP_LABELS: Record<string, string> = {
  ITL: 'ITL — ichki trening yuklamasi',
  TL: 'TL — tashqi yuklama',
  TJ: 'TJ — tiklanish tanqisligi',
  JY: 'JY — jismoniy yuklama',
  TT: 'TT — texnik yuklama',
}

export default function LoadResult() {
  const { id } = useParams()
  const nav = useNavigate()
  const { state, athlete } = useStore()

  const session = state.sessions.find((s) => s.id === id)
  const r = useMemo(
    () => (session ? evaluateInContext(session, athlete, state.sessions) : null),
    [session, athlete, state.sessions],
  )

  if (!session || !r) {
    return (
      <div className="flex-1 flex flex-col bg-slate-50">
        <TopBar title="Yuklama natijasi" back />
        <Empty text="Mashg'ulot topilmadi." icon={<Info size={28} />} />
      </div>
    )
  }

  const au = calcSRPE(session.duration, session.rpe)
  const sevStyle = {
    success: { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-800', icon: <CheckCircle2 size={18} className="text-emerald-600" /> },
    neutral: { bg: 'bg-sky-50', border: 'border-sky-200', text: 'text-sky-800', icon: <Info size={18} className="text-sky-600" /> },
    warning: { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-800', icon: <AlertTriangle size={18} className="text-amber-600" /> },
    danger: { bg: 'bg-orange-50', border: 'border-orange-200', text: 'text-orange-800', icon: <AlertTriangle size={18} className="text-orange-600" /> },
    critical: { bg: 'bg-rose-50', border: 'border-rose-300', text: 'text-rose-800', icon: <Stethoscope size={18} className="text-rose-600" /> },
  }[r.decision.severity]

  const zoneMismatch = r.zone.id !== r.hrZone.id

  return (
    <div className="flex-1 flex flex-col bg-slate-50">
      <TopBar title="Yuklama natijasi" subtitle={fmtDate(session.date)} back />

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 pb-28">
        {/* Asosiy ikki ko'rsatkich */}
        <div className="grid grid-cols-2 gap-2.5 animate-fade-up">
          <div className="rounded-2xl p-4 shadow-card bg-amber-50">
            <p className="text-[11px] font-medium text-amber-800/70">Jami yuklama (AU)</p>
            <p className="text-3xl font-bold tnum text-amber-900 mt-1">{au.toLocaleString('uz')}</p>
            <p className="text-[11px] text-amber-800/70 mt-0.5">
              ({session.duration} × {session.rpe})
            </p>
          </div>
          <div
            className="rounded-2xl p-4 shadow-card"
            style={{ background: r.interpretation.bg }}
          >
            <p className="text-[11px] font-medium opacity-75" style={{ color: r.interpretation.color }}>
              Yuklama indeksi
            </p>
            <p className="text-3xl font-bold tnum mt-1" style={{ color: r.interpretation.color }}>
              {r.bgmyki.toFixed(2)}
            </p>
            <p className="text-[11px] mt-0.5 font-semibold" style={{ color: r.interpretation.color }}>
              {r.interpretation.label}
            </p>
          </div>
        </div>

        {/* Zona */}
        <div>
          <SectionTitle>Yuklama zonasi</SectionTitle>
          <Card>
            <div className="flex items-center gap-3">
              <div
                className="w-11 h-11 rounded-xl grid place-items-center font-bold text-lg shrink-0"
                style={{ background: r.zone.bg, color: r.zone.color }}
              >
                {r.zone.id.replace('Z', '')}
              </div>
              <div className="min-w-0">
                <p className="font-bold text-slate-900">
                  {r.zone.id} — {r.zone.name}
                </p>
                <p className="text-xs text-slate-500">
                  RPE {r.zone.rpeRange[0]}–{r.zone.rpeRange[1]} · {r.zone.purpose}
                </p>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5">
              <Row label="Puls bo'yicha zona">
                <Badge color={r.hrZone.color} bg={r.hrZone.bg}>
                  {r.hrZone.id} · {r.hrPercent}% HRmax
                </Badge>
              </Row>
              <Row label="Tashqi yuklama (TL)">
                <span className="tnum font-semibold text-slate-800">{r.TL}</span>
              </Row>
            </div>

            {zoneMismatch && (
              <p className="mt-3 text-[11px] text-amber-700 bg-amber-50 rounded-lg px-2.5 py-2 leading-relaxed">
                Diqqat: subyektiv baho ({r.zone.id}) va puls ko'rsatkichi ({r.hrZone.id}) mos
                kelmayapti. Pulsometr ma'lumotini yoki RPE bahosini qayta tekshiring.
              </p>
            )}
          </Card>
        </div>

        {/* BGMYKI tarkibi */}
        <div>
          <SectionTitle>Kompleks indeks tarkibi (BGMYKI)</SectionTitle>
          <Card>
            <p className="text-[11px] text-slate-500 mb-3 leading-relaxed">
              BGMYKI = 0,25·ITL + 0,20·TL + 0,20·TJ + 0,15·JY + 0,20·TT
            </p>
            <div className="space-y-2.5">
              {(Object.keys(COMP_LABELS) as (keyof ReturnType<typeof weights>)[]).map((k) => {
                const v = r.components[k]
                const contrib = r.contributions[k]
                return (
                  <div key={k}>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="text-slate-600 font-medium">{COMP_LABELS[k]}</span>
                      <span className="tnum text-slate-500">
                        {v.toFixed(2)} × {weights()[k].toFixed(2)} ={' '}
                        <strong className="text-slate-800">{contrib.toFixed(3)}</strong>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-brand-600 transition-all"
                        style={{ width: `${v * 100}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 flex justify-between text-sm">
              <span className="font-semibold text-slate-700">Jami indeks</span>
              <span className="font-bold tnum" style={{ color: r.interpretation.color }}>
                {r.bgmyki.toFixed(2)}
              </span>
            </div>
          </Card>
        </div>

        {/* Qaror va tavsiyalar */}
        <div>
          <SectionTitle>Tavsiyalar</SectionTitle>
          <div className={`rounded-2xl border ${sevStyle.border} ${sevStyle.bg} p-4`}>
            <div className="flex items-start gap-2.5">
              {sevStyle.icon}
              <div className="min-w-0">
                <p className={`text-xs font-semibold ${sevStyle.text} opacity-70`}>
                  {r.decision.rule}-qoida · {r.decision.condition}
                </p>
                <p className={`font-bold ${sevStyle.text} mt-0.5 leading-snug`}>
                  {r.decision.action}
                </p>
                <span
                  className={`chip mt-2 bg-white/70 ${sevStyle.text}`}
                >
                  Yuklama: {r.decision.deltaLabel}
                </span>
              </div>
            </div>

            <ul className="mt-3.5 space-y-2">
              {r.decision.recommendations.map((t, i) => (
                <li key={i} className={`flex items-start gap-2 text-[13px] ${sevStyle.text}`}>
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0 opacity-60" />
                  <span className="leading-snug">{t}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Zonalar jadvali */}
        <div>
          <SectionTitle>Zonalar shkalasi</SectionTitle>
          <Card className="!p-0 overflow-hidden">
            {zones().map((z) => (
              <div
                key={z.id}
                className={`flex items-center gap-3 px-3.5 py-2.5 border-b border-slate-100 last:border-0 ${
                  z.id === r.zone.id ? 'bg-slate-50' : ''
                }`}
              >
                <span
                  className="w-1.5 h-9 rounded-full shrink-0"
                  style={{ background: z.color }}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-slate-800">
                    {z.id} · {z.name}
                    {z.id === r.zone.id && (
                      <span className="ml-1.5 text-[10px] font-bold text-brand-700">← joriy</span>
                    )}
                  </p>
                  <p className="text-[11px] text-slate-500">{z.purpose}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[11px] text-slate-500 tnum">RPE {z.rpeRange[0]}–{z.rpeRange[1]}</p>
                  <p className="text-[11px] text-slate-400 tnum">{z.hrRange[0]}–{z.hrRange[1]}%</p>
                </div>
              </div>
            ))}
          </Card>
        </div>
      </div>

      <div
        className="sticky bottom-0 bg-white border-t border-slate-200 px-4 pt-3"
        style={{ paddingBottom: 'calc(1rem + var(--safe-bottom))' }}
      >
        <button className="btn-primary w-full" onClick={() => nav('/plan')}>
          Keyingi mashg'ulot rejasi <ArrowRight size={18} />
        </button>
      </div>
    </div>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-slate-500">{label}</span>
      {children}
    </div>
  )
}
