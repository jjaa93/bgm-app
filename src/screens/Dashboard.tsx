import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BarChart, Bar, XAxis, ResponsiveContainer, Cell, Tooltip,
} from 'recharts'
import {
  Flame, Gauge as GaugeIcon, HeartPulse, Moon, Plus, Bell, ChevronRight,
  Users, FileBarChart, BookOpen, ShieldCheck, CalendarPlus,
} from 'lucide-react'
import { useStore } from '../store'
import { Card, SectionTitle, StatTile, Avatar, Badge } from '../components/ui'
import {
  calcSRPE, calcBGMYKI, evaluateInContext, sessionsInRange, athleteStatus,
  addDays, todayISO, dayNameShort, fmtDateShort, avg, sum, zoneByRPE,
} from '../lib/model'

export default function Dashboard() {
  const nav = useNavigate()
  const { state, athlete, isAdmin, isCoach } = useStore()

  const data = useMemo(() => {
    const today = todayISO()
    const from = addDays(today, -6)
    const week = sessionsInRange(state.sessions, athlete.id, from, today)

    // So'nggi 7 kunning har biri uchun ustun (mashg'ulot bo'lmasa — 0)
    const bars = Array.from({ length: 7 }, (_, i) => {
      const date = addDays(from, i)
      const s = week.find((x) => x.date === date)
      const au = s ? calcSRPE(s.duration, s.rpe) : 0
      return {
        date,
        label: dayNameShort(date),
        full: fmtDateShort(date),
        au,
        zone: s ? zoneByRPE(s.rpe).color : '#e2e8f0',
        has: !!s,
      }
    })

    const last = week[week.length - 1]
    const status = athleteStatus(
      athlete, state.sessions, from, today, addDays(today, -13), addDays(today, -7),
    )

    return {
      bars,
      last,
      lastResult: last ? evaluateInContext(last, athlete, state.sessions) : null,
      weekAU: sum(week.map((s) => calcSRPE(s.duration, s.rpe))),
      avgRPE: avg(week.map((s) => s.rpe)),
      avgHR: avg(week.map((s) => s.avgHR)),
      avgRecovery: avg(week.map((s) => s.recovery)),
      avgIndex: avg(week.map((s) => calcBGMYKI(s, athlete).bgmyki)),
      status,
      count: week.length,
    }
  }, [state.sessions, athlete])

  const statusTone =
    data.status.status === 'optimal' ? { c: '#16a34a', bg: '#dcfce7', t: 'Yaxshi holat' }
    : data.status.status === 'diqqat' ? { c: '#ea580c', bg: '#ffedd5', t: 'Diqqat talab etadi' }
    : data.status.status === 'past' ? { c: '#0284c7', bg: '#e0f2fe', t: 'Yuklama past' }
    : { c: '#dc2626', bg: '#fee2e2', t: 'Yuklama yuqori' }

  return (
    <div className="flex-1 flex flex-col bg-slate-50">
      <header
        className="sticky top-0 z-30 bg-brand-700 text-white"
        style={{ paddingTop: 'var(--safe-top)' }}
      >
        <div className="flex items-center justify-between px-4 h-14">
          <div>
            <p className="text-[11px] text-brand-200 leading-none">Bosh sahifa</p>
            <h1 className="font-semibold leading-tight mt-0.5">Sportchi profili</h1>
          </div>
          <button
            onClick={() => nav('/monitoring')}
            className="relative p-2 rounded-lg hover:bg-white/10"
            aria-label="Bildirishnomalar"
          >
            <Bell size={20} />
            {data.status.status !== 'optimal' && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-400" />
            )}
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 pb-24 pt-4 space-y-4">
        {/* Sportchi kartasi */}
        <Card className="animate-fade-up">
          <div className="flex items-center gap-3">
            <Avatar initials={athlete.initials} color={athlete.avatarColor} size={50} />
            <div className="min-w-0 flex-1">
              <h2 className="font-bold text-slate-900 truncate">{athlete.fullName}</h2>
              <p className="text-xs text-slate-500">{athlete.group}</p>
              <p className="text-xs text-slate-500">
                {athlete.age} yosh &nbsp;|&nbsp; {athlete.level}
              </p>
            </div>
          </div>
          <div className="mt-3">
            <Badge color={statusTone.c} bg={statusTone.bg}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: statusTone.c }} />
              {statusTone.t}
            </Badge>
          </div>
        </Card>

        {/* Asosiy ko'rsatkichlar */}
        <div className="grid grid-cols-2 gap-2.5">
          <StatTile
            icon={<Flame size={14} />}
            label="Haftalik yuklama"
            value={data.weekAU.toLocaleString('uz')}
            unit="AU"
            hint={`reja ${athlete.weeklyBaseAU.toLocaleString('uz')} AU`}
            tone={data.status.status === 'optimal' ? 'good' : data.status.status === 'diqqat' ? 'warn' : 'default'}
          />
          <StatTile
            icon={<GaugeIcon size={14} />}
            label="RPE (o'rtacha)"
            value={data.avgRPE ? data.avgRPE.toFixed(1) : '—'}
            unit="/ 10"
            hint={data.avgIndex ? `indeks ${data.avgIndex.toFixed(2)}` : undefined}
          />
          <StatTile
            icon={<HeartPulse size={14} />}
            label="Puls (o'rtacha)"
            value={data.avgHR ? Math.round(data.avgHR) : '—'}
            unit="urish/min"
          />
          <StatTile
            icon={<Moon size={14} />}
            label="Tiklanish"
            value={data.avgRecovery ? data.avgRecovery.toFixed(1) : '—'}
            unit="/ 5"
          />
        </div>

        {data.count === 0 && (
          <Card className="text-center py-7 animate-fade-up">
            <CalendarPlus size={30} className="mx-auto text-brand-300 mb-2.5" />
            <p className="text-[14px] font-semibold text-slate-800">
              Hali mashg'ulot kiritilmagan
            </p>
            <p className="text-[12px] text-slate-500 mt-1 leading-relaxed px-4">
              Birinchi mashg'ulotni kiriting — ilova yuklamani hisoblab,
              zonani aniqlaydi va keyingi mashg'ulot uchun tavsiya beradi.
            </p>
            <button className="btn-primary !py-2.5 mt-4 px-6" onClick={() => nav('/input')}>
              <Plus size={16} /> Mashg'ulot kiritish
            </button>
          </Card>
        )}

        {/* So'nggi 7 kun */}
        <div>
          <SectionTitle
            action={
              <button
                onClick={() => nav('/monitoring')}
                className="text-xs font-semibold text-brand-700 flex items-center gap-0.5"
              >
                Batafsil <ChevronRight size={14} />
              </button>
            }
          >
            So'nggi 7 kun
          </SectionTitle>
          <Card className="pb-2">
            <div className="h-36">
              <ResponsiveContainer width="100%" height={144}>
                <BarChart data={data.bars} margin={{ top: 6, right: 0, left: 0, bottom: 0 }}>
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                  />
                  <Tooltip
                    cursor={{ fill: '#f1f5f9' }}
                    contentStyle={{
                      borderRadius: 12, border: '1px solid #e2e8f0',
                      fontSize: 12, boxShadow: '0 4px 12px rgba(0,0,0,.08)',
                    }}
                    formatter={(v: number) => [`${v} AU`, 'Yuklama']}
                    labelFormatter={(_, p) => p?.[0]?.payload?.full ?? ''}
                  />
                  <Bar isAnimationActive={false} dataKey="au" radius={[6, 6, 0, 0]} maxBarSize={30}>
                    {data.bars.map((b, i) => (
                      <Cell key={i} fill={b.has ? b.zone : '#e2e8f0'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[11px] text-slate-500 text-center pt-1">
              {data.count} ta mashg'ulot &nbsp;·&nbsp; rang yuklama zonasini bildiradi
            </p>
          </Card>
        </div>

        {/* Oxirgi mashg'ulot natijasi */}
        {data.last && data.lastResult && (
          <div>
            <SectionTitle>Oxirgi mashg'ulot</SectionTitle>
            <Card onClick={() => nav(`/result/${data.last!.id}`)}>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">{fmtDateShort(data.last.date)} · {data.last.type}</p>
                  <p className="font-bold text-slate-900 mt-0.5">
                    {calcSRPE(data.last.duration, data.last.rpe).toLocaleString('uz')} AU
                    <span className="text-slate-400 font-medium text-sm">
                      {' '}· {data.last.duration} daq · RPE {data.last.rpe}
                    </span>
                  </p>
                  <div className="flex gap-1.5 mt-2">
                    <Badge color={data.lastResult.zone.color} bg={data.lastResult.zone.bg}>
                      {data.lastResult.zone.id} · {data.lastResult.zone.name}
                    </Badge>
                    <Badge
                      color={data.lastResult.interpretation.color}
                      bg={data.lastResult.interpretation.bg}
                    >
                      {data.lastResult.bgmyki.toFixed(2)}
                    </Badge>
                  </div>
                </div>
                <ChevronRight size={18} className="text-slate-300 shrink-0" />
              </div>
            </Card>
          </div>
        )}

        {/* Tezkor o'tishlar */}
        <div className="grid grid-cols-3 gap-2.5 pt-1">
          {isAdmin && (
            <QuickLink icon={<ShieldCheck size={18} />} label="Admin panel" onClick={() => nav('/admin')} />
          )}
          {isCoach && (
            <QuickLink icon={<Users size={18} />} label="Murabbiy paneli" onClick={() => nav('/coach')} />
          )}
          <QuickLink icon={<FileBarChart size={18} />} label="Hisobot" onClick={() => nav('/report')} />
          <QuickLink icon={<BookOpen size={18} />} label="Model" onClick={() => nav('/model')} />
        </div>
      </div>

      {/* Mashg'ulot qo'shish */}
      <button
        onClick={() => nav('/input')}
        className="absolute right-4 bottom-20 w-14 h-14 rounded-full bg-brand-700 text-white
                   shadow-lift grid place-items-center active:scale-95 transition z-20"
        aria-label="Mashg'ulot qo'shish"
      >
        <Plus size={26} />
      </button>
    </div>
  )
}

function QuickLink({
  icon, label, onClick,
}: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="card p-3 flex flex-col items-center gap-1.5 text-brand-700 active:scale-[0.97] transition"
    >
      {icon}
      <span className="text-[10.5px] font-semibold text-slate-600 text-center leading-tight">
        {label}
      </span>
    </button>
  )
}
