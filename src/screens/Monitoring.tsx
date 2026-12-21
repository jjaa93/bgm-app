import { useMemo, useState } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ReferenceArea, BarChart, Bar, Cell, Legend,
} from 'recharts'
import {
  Flame, HeartPulse, Moon, Activity, BatteryLow, Check, Minus, Gauge,
} from 'lucide-react'
import { useStore } from '../store'
import { TopBar, Card, SectionTitle, Segmented, Badge } from '../components/ui'
import {
  calcSRPE, calcBGMYKI, sessionsInRange, addDays, todayISO,
  fmtDateShort, avg, sum, zones, zoneByRPE,
} from '../lib/model'

type Period = 'hafta' | 'oy' | 'umumiy'

const PERIOD_DAYS: Record<Period, number> = { hafta: 7, oy: 30, umumiy: 120 }

/** Monitoring kartasi — infografika 9-bo'limi */
const MONITORING_CARD: { name: string; d: boolean; w: boolean; m: boolean }[] = [
  { name: 'Mashg\'ulot davomiyligi', d: true, w: true, m: true },
  { name: 'RPE', d: true, w: true, m: true },
  { name: 'sRPE', d: true, w: true, m: true },
  { name: 'Puls', d: true, w: true, m: true },
  { name: 'Tiklanish', d: true, w: true, m: true },
  { name: 'Uyqu', d: true, w: true, m: true },
  { name: 'Charchoq', d: true, w: true, m: true },
  { name: 'Texnik sifat', d: false, w: true, m: true },
  { name: 'Egiluvchanlik', d: false, w: true, m: true },
  { name: 'Kuch', d: false, w: true, m: true },
  { name: 'Maxsus chidamlilik', d: false, w: false, m: true },
  { name: 'Musobaqa kombinatsiyasi', d: false, w: false, m: true },
]

export default function Monitoring() {
  const { state, athlete } = useStore()
  const [period, setPeriod] = useState<Period>('hafta')

  const d = useMemo(() => {
    const today = todayISO()
    const from = addDays(today, -(PERIOD_DAYS[period] - 1))
    const list = sessionsInRange(state.sessions, athlete.id, from, today)

    const series = list.map((s) => ({
      date: s.date,
      label: fmtDateShort(s.date),
      indeks: calcBGMYKI(s, athlete).bgmyki,
      au: calcSRPE(s.duration, s.rpe),
      rpe: s.rpe,
      puls: s.avgHR,
      zone: zoneByRPE(s.rpe).color,
    }))

    // Zonalar bo'yicha taqsimot
    const zoneDist = zones().map((z) => ({
      name: z.id,
      full: z.name,
      soni: list.filter((s) => zoneByRPE(s.rpe).id === z.id).length,
      color: z.color,
    }))

    return {
      list,
      series,
      zoneDist,
      sRPE: avg(list.map((s) => calcSRPE(s.duration, s.rpe))),
      totalAU: sum(list.map((s) => calcSRPE(s.duration, s.rpe))),
      puls: avg(list.map((s) => s.avgHR)),
      recovery: avg(list.map((s) => s.recovery)),
      sleep: avg(list.map((s) => s.sleep)),
      fatigue: avg(list.map((s) => s.fatigue)),
      index: avg(list.map((s) => calcBGMYKI(s, athlete).bgmyki)),
    }
  }, [state.sessions, athlete, period])

  return (
    <div className="flex-1 flex flex-col bg-slate-50">
      <TopBar title="Monitoring" subtitle={athlete.fullName} />

      <div className="px-4 pt-3">
        <Segmented
          value={period}
          onChange={setPeriod}
          options={[
            { value: 'hafta', label: 'Haftalik' },
            { value: 'oy', label: 'Oylik' },
            { value: 'umumiy', label: 'Umumiy' },
          ]}
        />
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4 pb-6">
        {/* Yuklama indeksi dinamikasi */}
        <div>
          <SectionTitle
            action={
              <Badge color="#1d33d4" bg="#dbe6ff">
                o'rtacha {d.index.toFixed(2)}
              </Badge>
            }
          >
            Yuklama indeksi dinamikasi
          </SectionTitle>
          <Card>
            <div className="h-44 -ml-2">
              <ResponsiveContainer width="100%" height={176}>
                <LineChart data={d.series} margin={{ top: 6, right: 8, left: -14, bottom: 0 }}>
                  {/* Optimal zona 0,50–0,75 */}
                  <ReferenceArea y1={0.5} y2={0.75} fill="#dcfce7" fillOpacity={0.7} />
                  <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
                  <XAxis
                    dataKey="label" tickLine={false} axisLine={false}
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                    interval={period === 'hafta' ? 0 : 'preserveStartEnd'}
                    minTickGap={12}
                  />
                  <YAxis
                    domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]}
                    tickLine={false} axisLine={false}
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12, border: '1px solid #e2e8f0',
                      fontSize: 12, boxShadow: '0 4px 12px rgba(0,0,0,.08)',
                    }}
                    formatter={(v: number) => [v.toFixed(2), 'Indeks']}
                  />
                  <Line isAnimationActive={false}
                    type="monotone" dataKey="indeks" stroke="#2543e8" strokeWidth={2.4}
                    dot={{ r: 3, fill: '#2543e8', strokeWidth: 0 }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[11px] text-slate-500 text-center">
              Yashil maydon — optimal oraliq (0,50–0,75)
            </p>
          </Card>
        </div>

        {/* Ko'rsatkichlar */}
        <div>
          <SectionTitle>Ko'rsatkichlar</SectionTitle>
          <Card className="!p-0 overflow-hidden">
            <Metric
              icon={<Flame size={16} className="text-orange-500" />}
              label="sRPE (o'rtacha)" value={`${Math.round(d.sRPE)} AU`}
            />
            <Metric
              icon={<Gauge size={16} className="text-brand-600" />}
              label="Jami yuklama" value={`${d.totalAU.toLocaleString('uz')} AU`}
            />
            <Metric
              icon={<HeartPulse size={16} className="text-rose-500" />}
              label="Puls (o'rtacha)" value={`${Math.round(d.puls)} urish/min`}
            />
            <Metric
              icon={<Moon size={16} className="text-indigo-500" />}
              label="Tiklanish (o'rtacha)" value={`${d.recovery.toFixed(1)} / 5`}
            />
            <Metric
              icon={<Moon size={16} className="text-sky-500" />}
              label="Uyqu sifati" value={`${Math.round(((d.sleep - 1) / 4) * 100)}%`}
            />
            <Metric
              icon={<BatteryLow size={16} className="text-amber-600" />}
              label="Charchoq darajasi" value={`${d.fatigue.toFixed(1)} / 5`} last
            />
          </Card>
        </div>

        {/* Zonalar taqsimoti */}
        <div>
          <SectionTitle>Yuklama zonalari bo'yicha taqsimot</SectionTitle>
          <Card>
            <div className="h-36 -ml-3">
              <ResponsiveContainer width="100%" height={144}>
                <BarChart data={d.zoneDist} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
                  <XAxis dataKey="name" tickLine={false} axisLine={false}
                    tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false}
                    tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <Tooltip
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                    formatter={(v: number, _n, p) => [`${v} ta mashg'ulot`, p.payload.full]}
                  />
                  <Bar isAnimationActive={false} dataKey="soni" radius={[6, 6, 0, 0]} maxBarSize={46}>
                    {d.zoneDist.map((z, i) => <Cell key={i} fill={z.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        {/* Monitoring kartasi */}
        <div>
          <SectionTitle>Monitoring kartasi</SectionTitle>
          <Card className="!p-0 overflow-hidden">
            <div className="grid grid-cols-[1fr,44px,44px,44px] items-center px-3.5 py-2 bg-slate-50 border-b border-slate-100">
              <span className="text-[11px] font-bold text-slate-600">Ko'rsatkich</span>
              <span className="text-[10px] font-bold text-slate-500 text-center">Kun</span>
              <span className="text-[10px] font-bold text-slate-500 text-center">Hafta</span>
              <span className="text-[10px] font-bold text-slate-500 text-center">Oy</span>
            </div>
            {MONITORING_CARD.map((row) => (
              <div
                key={row.name}
                className="grid grid-cols-[1fr,44px,44px,44px] items-center px-3.5 py-2 border-b border-slate-100 last:border-0"
              >
                <span className="text-[12.5px] text-slate-700 truncate pr-2">{row.name}</span>
                <Tick on={row.d} /><Tick on={row.w} /><Tick on={row.m} />
              </div>
            ))}
          </Card>
        </div>
      </div>
    </div>
  )
}

function Metric({
  icon, label, value, last,
}: { icon: React.ReactNode; label: string; value: string; last?: boolean }) {
  return (
    <div className={`flex items-center gap-3 px-3.5 py-3 ${last ? '' : 'border-b border-slate-100'}`}>
      {icon}
      <span className="text-[13px] text-slate-700 flex-1">{label}</span>
      <span className="text-[13px] font-bold tnum text-slate-900">{value}</span>
    </div>
  )
}

function Tick({ on }: { on: boolean }) {
  return (
    <span className="grid place-items-center">
      {on
        ? <Check size={15} className="text-emerald-600" strokeWidth={3} />
        : <Minus size={14} className="text-slate-300" />}
    </span>
  )
}
