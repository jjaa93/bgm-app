import { useMemo, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts'
import { FileSpreadsheet, FileText, TrendingDown, TrendingUp, CalendarRange } from 'lucide-react'
import { useStore } from '../store'
import { TopBar, Card, SectionTitle, Segmented, Gauge, Empty } from '../components/ui'
import {
  calcSRPE, calcBGMYKI, sessionsInRange, efficiency, addDays, todayISO,
  fmtDateShort, fmtDate, sum, avg, zoneByRPE,
} from '../lib/model'
import { exportExcel, exportPDF } from '../lib/export'

type Tab = 'umumiy' | 'jismoniy' | 'texnik' | 'funksional'

export default function Report() {
  const { state, athlete } = useStore()
  const [tab, setTab] = useState<Tab>('umumiy')
  const [to, setTo] = useState(todayISO())
  const [from, setFrom] = useState(addDays(todayISO(), -27))
  const [msg, setMsg] = useState('')

  const d = useMemo(() => {
    const list = sessionsInRange(state.sessions, athlete.id, from, to)
    const days = Math.max(1, Math.round(
      (new Date(to + 'T00:00:00').getTime() - new Date(from + 'T00:00:00').getTime()) / 864e5,
    ) + 1)
    const prevTo = addDays(from, -1)
    const prevFrom = addDays(prevTo, -(days - 1))
    const prev = sessionsInRange(state.sessions, athlete.id, prevFrom, prevTo)

    const totalAU = sum(list.map((s) => calcSRPE(s.duration, s.rpe)))
    const prevAU = sum(prev.map((s) => calcSRPE(s.duration, s.rpe)))
    const delta = prevAU ? Math.round(((totalAU - prevAU) / prevAU) * 100) : 0

    // Haftalar bo'yicha jamlanma
    const weeks: { label: string; au: number; color: string }[] = []
    for (let i = 0; i < days; i += 7) {
      const ws = addDays(from, i)
      const we = addDays(ws, 6) > to ? to : addDays(ws, 6)
      const wl = sessionsInRange(state.sessions, athlete.id, ws, we)
      const au = sum(wl.map((s) => calcSRPE(s.duration, s.rpe)))
      weeks.push({
        label: fmtDateShort(ws),
        au,
        color: au > athlete.weeklyBaseAU * 1.1 ? '#ef4444'
          : au < athlete.weeklyBaseAU * 0.7 ? '#0ea5e9' : '#db2777',
      })
    }

    return {
      list, prev, totalAU, delta, weeks, days,
      eff: efficiency(list, athlete),
      avgRPE: avg(list.map((s) => s.rpe)),
      avgHR: avg(list.map((s) => s.avgHR)),
      avgIndex: avg(list.map((s) => calcBGMYKI(s, athlete).bgmyki)),
      avgDur: avg(list.map((s) => s.duration)),
      avgRec: avg(list.map((s) => s.recovery)),
      avgSleep: avg(list.map((s) => s.sleep)),
      avgFat: avg(list.map((s) => s.fatigue)),
      avgErr: avg(list.map((s) => s.technicalErrors)),
      avgTech: avg(list.map((s) => s.technicalLoad)),
      avgPhys: avg(list.map((s) => s.physicalLoad)),
      zoneDist: ['Z1', 'Z2', 'Z3', 'Z4'].map((z) => ({
        z, n: list.filter((s) => zoneByRPE(s.rpe).id === z).length,
      })),
    }
  }, [state.sessions, athlete, from, to])

  const [busy, setBusy] = useState(false)

  async function doExport(kind: 'xlsx' | 'pdf') {
    if (!d.list.length) { setMsg('Tanlangan davrda ma\'lumot yo\'q.'); return }
    setBusy(true)
    setMsg('Fayl tayyorlanmoqda...')
    try {
      const input = { athlete, sessions: d.list, all: state.sessions, from, to }
      const name = kind === 'xlsx' ? await exportExcel(input) : await exportPDF(input)
      setMsg(`Fayl tayyorlandi: ${name}`)
    } catch {
      setMsg('Eksportda xatolik yuz berdi.')
    } finally {
      setBusy(false)
      setTimeout(() => setMsg(''), 4000)
    }
  }

  return (
    <div className="flex-1 flex flex-col bg-slate-50">
      <TopBar title="Hisobot" subtitle={athlete.fullName} back />

      <div className="px-4 pt-3 space-y-3">
        {/* Davr tanlash */}
        <Card className="!p-3">
          <div className="flex items-center gap-1.5 text-slate-500 mb-2">
            <CalendarRange size={14} />
            <span className="text-[11px] font-medium">Hisobot davri</span>
          </div>
          <div className="flex items-center gap-2">
            <input type="date" className="input !py-2 !text-sm" value={from} max={to}
              onChange={(e) => setFrom(e.target.value)} />
            <span className="text-slate-400 text-sm">—</span>
            <input type="date" className="input !py-2 !text-sm" value={to} max={todayISO()}
              min={from} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div className="flex gap-1.5 mt-2">
            {[7, 28, 90].map((n) => (
              <button
                key={n}
                onClick={() => { setTo(todayISO()); setFrom(addDays(todayISO(), -(n - 1))) }}
                className="btn-sm bg-slate-100 text-slate-600 flex-1"
              >
                {n} kun
              </button>
            ))}
          </div>
        </Card>

        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'umumiy', label: 'Umumiy' },
            { value: 'jismoniy', label: 'Jismoniy' },
            { value: 'texnik', label: 'Texnik' },
            { value: 'funksional', label: 'Funksional' },
          ]}
        />
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4 pb-6">
        {!d.list.length ? (
          <Empty text="Tanlangan davrda mashg'ulot ma'lumotlari topilmadi." />
        ) : (
          <>
            {/* Umumiy yuklama */}
            <Card>
              <p className="text-[11px] text-slate-500">Umumiy yuklama</p>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-3xl font-bold tnum text-slate-900">
                  {d.totalAU.toLocaleString('uz')}
                </span>
                <span className="text-sm text-slate-500 font-medium">AU</span>
                {d.delta !== 0 && (
                  <span
                    className={`ml-auto text-sm font-bold flex items-center gap-0.5 ${
                      d.delta > 0 ? 'text-rose-600' : 'text-emerald-600'
                    }`}
                  >
                    {d.delta > 0 ? <TrendingUp size={15} /> : <TrendingDown size={15} />}
                    {d.delta > 0 ? '+' : ''}{d.delta}%
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {fmtDate(from)} — {fmtDate(to)} · {d.list.length} ta mashg'ulot
              </p>

              <div className="h-36 mt-3 -ml-3">
                <ResponsiveContainer width="100%" height={144}>
                  <BarChart data={d.weeks} margin={{ top: 6, right: 6, left: -14, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
                    <XAxis dataKey="label" tickLine={false} axisLine={false}
                      tick={{ fontSize: 10, fill: '#94a3b8' }} />
                    <YAxis tickLine={false} axisLine={false}
                      tick={{ fontSize: 10, fill: '#94a3b8' }}
                      tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : String(v))} />
                    <Tooltip
                      cursor={{ fill: '#f8fafc' }}
                      contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                      formatter={(v: number) => [`${v.toLocaleString('uz')} AU`, 'Hafta']}
                    />
                    <Bar isAnimationActive={false} dataKey="au" radius={[6, 6, 0, 0]} maxBarSize={40}>
                      {d.weeks.map((w, i) => <Cell key={i} fill={w.color} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Yo'nalish bo'yicha ko'rsatkichlar */}
            {tab === 'umumiy' && (
              <div>
                <SectionTitle>Samaradorlik ko'rsatkichlari</SectionTitle>
                <Card>
                  <div className="flex justify-around">
                    <Gauge value={d.eff.technical} label="Texnik sifat" color="#db2777" />
                    <Gauge value={d.eff.recovery} label="Tiklanish" color="#16a34a" />
                    <Gauge value={d.eff.adaptation} label="Moslashuv" color="#7c3aed" />
                  </div>
                </Card>
              </div>
            )}

            {tab === 'jismoniy' && (
              <Card className="!p-0 overflow-hidden">
                <Row label="O'rtacha davomiylik" value={`${Math.round(d.avgDur)} daq`} />
                <Row label="O'rtacha sRPE" value={`${Math.round(d.totalAU / d.list.length)} AU`} />
                <Row label="O'rtacha RPE" value={d.avgRPE.toFixed(1)} />
                <Row label="Jismoniy yuklama bahosi" value={`${d.avgPhys.toFixed(1)} / 5`} />
                <Row label="Z3–Z4 zonadagi mashg'ulotlar"
                  value={`${d.zoneDist[2].n + d.zoneDist[3].n} ta`} last />
              </Card>
            )}

            {tab === 'texnik' && (
              <Card className="!p-0 overflow-hidden">
                <Row label="Texnik yuklama bahosi" value={`${d.avgTech.toFixed(1)} / 5`} />
                <Row label="O'rtacha texnik xatolar" value={d.avgErr.toFixed(1)} />
                <Row label="Texnik sifat ko'rsatkichi" value={`${d.eff.technical}%`} />
                <Row label="Texnika/kombinatsiya mashg'ulotlari"
                  value={`${d.list.filter((s) => s.type === 'Texnika' || s.type === 'Kombinatsiya').length} ta`}
                  last />
              </Card>
            )}

            {tab === 'funksional' && (
              <Card className="!p-0 overflow-hidden">
                <Row label="O'rtacha puls" value={`${Math.round(d.avgHR)} urish/min`} />
                <Row label="HRmax" value={`${220 - athlete.age} urish/min`} />
                <Row label="O'rtacha tiklanish" value={`${d.avgRec.toFixed(1)} / 5`} />
                <Row label="Uyqu sifati" value={`${Math.round(((d.avgSleep - 1) / 4) * 100)}%`} />
                <Row label="Charchoq darajasi" value={`${d.avgFat.toFixed(1)} / 5`} />
                <Row label="O'rtacha BGMYKI" value={d.avgIndex.toFixed(2)} last />
              </Card>
            )}

            {/* Zonalar */}
            <div>
              <SectionTitle>Zonalar bo'yicha taqsimot</SectionTitle>
              <Card>
                <div className="flex h-3 rounded-full overflow-hidden">
                  {d.zoneDist.map((z, i) => {
                    const colors = ['#16a34a', '#ca8a04', '#ea580c', '#dc2626']
                    const pct = d.list.length ? (z.n / d.list.length) * 100 : 0
                    return <div key={z.z} style={{ width: `${pct}%`, background: colors[i] }} />
                  })}
                </div>
                <div className="flex justify-between mt-2.5">
                  {d.zoneDist.map((z, i) => {
                    const colors = ['#16a34a', '#ca8a04', '#ea580c', '#dc2626']
                    return (
                      <div key={z.z} className="text-center">
                        <p className="text-[11px] font-bold" style={{ color: colors[i] }}>{z.z}</p>
                        <p className="text-[13px] font-bold tnum text-slate-800">{z.n}</p>
                        <p className="text-[10px] text-slate-400">
                          {d.list.length ? Math.round((z.n / d.list.length) * 100) : 0}%
                        </p>
                      </div>
                    )
                  })}
                </div>
              </Card>
            </div>
          </>
        )}
      </div>

      {/* Eksport */}
      <div
        className="sticky bottom-0 bg-white border-t border-slate-200 px-4 pt-3 space-y-2"
        style={{ paddingBottom: 'calc(1rem + var(--safe-bottom))' }}
      >
        {msg && (
          <p className="text-[11px] text-center text-brand-700 bg-brand-50 rounded-lg py-1.5 px-2">
            {msg}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2.5">
          <button className="btn-ghost !py-3" disabled={busy} onClick={() => doExport('xlsx')}>
            <FileSpreadsheet size={17} /> Excel
          </button>
          <button className="btn-primary !py-3" disabled={busy} onClick={() => doExport('pdf')}>
            <FileText size={17} /> PDF
          </button>
        </div>
      </div>
    </div>
  )
}

function Row({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <div className={`flex items-center justify-between px-3.5 py-3 ${last ? '' : 'border-b border-slate-100'}`}>
      <span className="text-[13px] text-slate-700">{label}</span>
      <span className="text-[13px] font-bold tnum text-slate-900">{value}</span>
    </div>
  )
}
