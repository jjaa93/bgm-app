import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Clock, Flame, CheckCircle2, Plus, TrendingUp, Info } from 'lucide-react'
import { useStore } from '../store'
import { TopBar, Card, SectionTitle, Segmented, Badge } from '../components/ui'
import {
  microcycle, mesocycle, mesocycleWeekIndex, planBlocks, distributeWeek, evaluateInContext,
  calcSRPE, sessionsInRange, weekStart, addDays, todayISO, fmtDateShort, sum, zoneByRPE,
} from '../lib/model'

export default function WeeklyPlan() {
  const nav = useNavigate()
  const { state, athlete } = useStore()
  const [tab, setTab] = useState<'hafta' | 'mezotsikl'>('hafta')

  const today = todayISO()
  const monday = weekStart(today)

  const plan = useMemo(() => {
    // Joriy mezotsikl haftasini aniqlash (4 haftalik 3+1 tsikl)
    const weeks = mesocycle(athlete.weeklyBaseAU)
    const wIdx = mesocycleWeekIndex(monday)
    const mWeek = weeks[wIdx]

    // Korreksiya: oxirgi mashg'ulot qarori keyingi yuklamaga ta'sir qiladi
    const history = state.sessions
      .filter((s) => s.athleteId === athlete.id)
      .sort((a, b) => a.date.localeCompare(b.date))
    const last = history[history.length - 1]
    const decision = last ? evaluateInContext(last, athlete, state.sessions).decision : null
    const factor = decision?.factor ?? 1

    const plannedWeekAU = Math.round(mWeek.au * factor)
    const days = distributeWeek(plannedWeekAU)

    // Haqiqiy bajarilgan yuklama
    const actual = sessionsInRange(state.sessions, athlete.id, monday, addDays(monday, 6))

    const rows = days.map((d, i) => {
      const date = addDays(monday, i)
      const s = actual.find((x) => x.date === date)
      const actualAU = s ? calcSRPE(s.duration, s.rpe) : 0
      // Rejadagi RPE o'rtachasidan davomiylikni chiqaramiz
      const planRPE = Number(d.rpe.replace(/[^\d–-]/g, '').split(/[–-]/).filter(Boolean)
        .reduce((a, b, _, arr) => a + Number(b) / arr.length, 0)) || 0
      const planMinutes = planRPE ? Math.round(d.au / planRPE / 5) * 5 : 0
      return { ...d, date, session: s, actualAU, planMinutes, planRPE, isToday: date === today }
    })

    return {
      mWeek, wIdx, weeks, factor, decision, plannedWeekAU, rows,
      actualWeekAU: sum(rows.map((r) => r.actualAU)),
    }
  }, [state.sessions, athlete, monday, today])

  const [selected, setSelected] = useState(() => {
    const i = microcycle().findIndex((_, idx) => addDays(monday, idx) === today)
    return i >= 0 ? i : 0
  })

  const day = plan.rows[selected]
  const blocks = planBlocks(day.session?.duration ?? day.planMinutes)

  return (
    <div className="flex-1 flex flex-col bg-slate-50">
      <TopBar
        title="Haftalik reja"
        subtitle={`${plan.mWeek.week}-hafta · ${plan.mWeek.goal}`}
      />

      <div className="px-4 pt-3">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'hafta', label: 'Haftalik mikrotsikl' },
            { value: 'mezotsikl', label: '4 haftalik tsikl' },
          ]}
        />
      </div>

      {tab === 'hafta' ? (
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4 pb-6">
          {/* Kun tanlagich */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
            {plan.rows.map((r, i) => (
              <button
                key={r.short}
                onClick={() => setSelected(i)}
                className={`shrink-0 w-[52px] rounded-xl py-2 border transition ${
                  selected === i
                    ? 'bg-brand-700 text-white border-brand-700 shadow-sm'
                    : r.isToday
                      ? 'bg-white border-brand-300 text-brand-700'
                      : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                <p className="text-[11px] font-bold">{r.short}</p>
                <p className={`text-[10px] ${selected === i ? 'text-brand-200' : 'text-slate-400'}`}>
                  {fmtDateShort(r.date)}
                </p>
                <span
                  className={`block mx-auto mt-1 w-1.5 h-1.5 rounded-full ${
                    r.session ? 'bg-emerald-400' : r.rest ? 'bg-slate-300' : 'bg-amber-300'
                  }`}
                />
              </button>
            ))}
          </div>

          {/* Haftalik yakun */}
          <Card>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-600">Haftalik yuklama</span>
              <Badge color="#1d33d4" bg="#dbe6ff">
                {plan.mWeek.week}-hafta · {plan.mWeek.percentLabel}
              </Badge>
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-2xl font-bold tnum text-slate-900">
                  {plan.actualWeekAU.toLocaleString('uz')}
                  <span className="text-sm font-medium text-slate-400">
                    {' '}/ {plan.plannedWeekAU.toLocaleString('uz')} AU
                  </span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">bajarildi / rejalashtirilgan</p>
              </div>
              <span className="text-sm font-bold tnum text-brand-700">
                {Math.round((plan.actualWeekAU / plan.plannedWeekAU) * 100)}%
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden mt-2.5">
              <div
                className="h-full rounded-full bg-brand-600 transition-all"
                style={{ width: `${Math.min(100, (plan.actualWeekAU / plan.plannedWeekAU) * 100)}%` }}
              />
            </div>
            {plan.decision && plan.factor !== 1 && (
              <p className="text-[11px] text-slate-500 mt-2.5 flex items-start gap-1.5 leading-relaxed">
                <TrendingUp size={13} className="mt-0.5 shrink-0 text-brand-600" />
                Korreksiya qo'llandi: {plan.decision.rule}-qoida bo'yicha reja{' '}
                <strong>{plan.decision.deltaLabel}</strong> o'zgartirildi.
              </p>
            )}
          </Card>

          {/* Tanlangan kun */}
          <div>
            <SectionTitle>
              {day.name} — {day.intensity}
            </SectionTitle>

            {day.rest ? (
              <Card className="text-center py-7">
                <p className="text-slate-400 text-sm">Dam olish kuni</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Faol tiklanish: yurish, cho'zilish, uyqu rejimi
                </p>
              </Card>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2.5 mb-2.5">
                  <Card className="!p-3.5">
                    <div className="flex items-center gap-1.5 text-slate-500 mb-1">
                      <Clock size={14} />
                      <span className="text-[11px] font-medium">Davomiylik</span>
                    </div>
                    <p className="text-xl font-bold tnum">
                      {day.session?.duration ?? day.planMinutes}
                      <span className="text-[11px] font-medium text-slate-500"> daqiqa</span>
                    </p>
                  </Card>
                  <Card className="!p-3.5">
                    <div className="flex items-center gap-1.5 text-slate-500 mb-1">
                      <Flame size={14} />
                      <span className="text-[11px] font-medium">Yuklama</span>
                    </div>
                    <p className="text-xl font-bold tnum">
                      {(day.session ? day.actualAU : day.au).toLocaleString('uz')}
                      <span className="text-[11px] font-medium text-slate-500"> AU</span>
                    </p>
                  </Card>
                </div>

                <Card>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-slate-600">Reja</span>
                    <span className="text-[11px] text-slate-500">{day.rpe}</span>
                  </div>
                  <p className="text-sm text-slate-800 font-medium">{day.content}</p>

                  {day.session ? (
                    <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-[13px] text-emerald-700 font-medium">
                        <CheckCircle2 size={15} /> Bajarildi
                      </span>
                      <button
                        onClick={() => nav(`/result/${day.session!.id}`)}
                        className="btn-sm bg-slate-100 text-slate-700"
                      >
                        Natijani ko'rish
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => nav('/input')}
                      className="mt-3 w-full btn-sm border border-brand-200 text-brand-700 bg-brand-50 py-2.5"
                    >
                      <Plus size={15} /> Mashg'ulotni kiritish
                    </button>
                  )}
                </Card>

                {/* Mashg'ulot tarkibi */}
                <div className="mt-3">
                  <SectionTitle>Mashg'ulot tarkibi</SectionTitle>
                  <Card>
                    <div className="flex h-2.5 rounded-full overflow-hidden mb-3">
                      {blocks.map((b) => (
                        <div key={b.name} style={{ width: `${b.percent}%`, background: b.color }} />
                      ))}
                    </div>
                    <div className="space-y-2">
                      {blocks.map((b) => (
                        <div key={b.name} className="flex items-center gap-2.5">
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ background: b.color }}
                          />
                          <span className="text-[13px] text-slate-700 flex-1 min-w-0 truncate">
                            {b.name}
                          </span>
                          <span className="text-[11px] text-slate-400 tnum">{b.percent}%</span>
                          <span className="text-[13px] font-semibold text-slate-800 tnum w-14 text-right">
                            {b.minutes} daq
                          </span>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        /* ── Mezotsikl ko'rinishi ────────────────────────── */
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 pb-6">
          <Card className="!bg-brand-50 !shadow-none border border-brand-100">
            <p className="text-[12px] text-brand-900 leading-relaxed flex items-start gap-2">
              <Info size={15} className="mt-0.5 shrink-0 text-brand-600" />
              <span>
                <strong>3+1 modeli:</strong> uch hafta yuklama ortib boradi, to'rtinchi hafta
                tiklanishga ajratiladi. Bazaviy haftalik yuklama —{' '}
                <strong className="tnum">{athlete.weeklyBaseAU.toLocaleString('uz')} AU</strong>{' '}
                ({athlete.level}).
              </span>
            </p>
          </Card>

          {plan.weeks.map((w) => {
            const active = w.week === plan.mWeek.week
            return (
              <Card
                key={w.week}
                className={active ? 'ring-2 ring-brand-500' : ''}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl grid place-items-center font-bold text-white shrink-0"
                    style={{ background: w.color }}
                  >
                    {w.week}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-slate-900">{w.week}-hafta</p>
                      {active && (
                        <Badge color="#1d33d4" bg="#dbe6ff">joriy</Badge>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">{w.goal}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold tnum text-slate-900">{w.auLabel}</p>
                    <p className="text-[11px] text-slate-500">{w.percentLabel} · AU</p>
                  </div>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden mt-3">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${(w.percent / 1.1) * 100}%`, background: w.color }}
                  />
                </div>
              </Card>
            )
          })}

          <SectionTitle>Haftalik mikrotsikl tuzilmasi</SectionTitle>
          <Card className="!p-0 overflow-hidden">
            {microcycle().map((d) => (
              <div
                key={d.short}
                className="flex items-center gap-3 px-3.5 py-2.5 border-b border-slate-100 last:border-0"
              >
                <span className="w-1.5 h-9 rounded-full shrink-0" style={{ background: d.color }} />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-slate-800">{d.name}</p>
                  <p className="text-[11px] text-slate-500 truncate">{d.content}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[11px] font-semibold text-slate-700">{d.intensity}</p>
                  <p className="text-[11px] text-slate-400">{d.rpe}</p>
                </div>
              </div>
            ))}
          </Card>
        </div>
      )}
    </div>
  )
}
