import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, ReferenceLine,
} from 'recharts'
import { AlertTriangle, ChevronRight, Users, TrendingUp, TrendingDown } from 'lucide-react'
import { useStore } from '../store'
import { TopBar, Card, SectionTitle, Segmented, Avatar, Badge } from '../components/ui'
import { athleteStatus, addDays, todayISO, avg } from '../lib/model'
import type { StatusLevel } from '../lib/types'

const TONE: Record<StatusLevel, { c: string; bg: string }> = {
  optimal: { c: '#16a34a', bg: '#dcfce7' },
  diqqat: { c: '#ea580c', bg: '#ffedd5' },
  yuqori: { c: '#dc2626', bg: '#fee2e2' },
  past: { c: '#0284c7', bg: '#e0f2fe' },
}

export default function CoachPanel() {
  const nav = useNavigate()
  const { state, setAthlete, settings } = useStore()
  const [tab, setTab] = useState<'guruh' | 'individual'>('guruh')

  const rows = useMemo(() => {
    const today = todayISO()
    const from = addDays(today, -6)
    const pFrom = addDays(today, -13)
    const pTo = addDays(today, -7)
    return state.athletes
      .map((a) => athleteStatus(a, state.sessions, from, today, pFrom, pTo))
      .sort((a, b) => b.weeklyAU - a.weeklyAU)
  }, [state.athletes, state.sessions])

  // Taqqoslash chizig'i: guruhdagi eng ko'p uchraydigan daraja bo'yicha baza
  const refLevel = (() => {
    const c: Record<string, number> = {}
    for (const a of state.athletes) c[a.level] = (c[a.level] ?? 0) + 1
    return Object.entries(c).sort((x, y) => y[1] - x[1])[0]?.[0] ?? '2-daraja'
  })()
  const refAU = settings.baseAU[refLevel] ?? 2200

  const needsAttention = rows.filter((r) => r.status !== 'optimal')
  const groupAvgIndex = avg(rows.map((r) => r.avgIndex))
  const groupAU = avg(rows.map((r) => r.weeklyAU))

  const chart = rows.map((r) => ({
    name: r.athlete.initials,
    full: r.athlete.fullName,
    au: r.weeklyAU,
    reja: r.athlete.weeklyBaseAU,
    color: TONE[r.status].c,
  }))

  return (
    <div className="flex-1 flex flex-col bg-slate-50">
      <TopBar title="Murabbiy paneli" subtitle="O'quv-mashq guruhi · oxirgi 7 kun" back />

      <div className="px-4 pt-3">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'guruh', label: 'Guruh' },
            { value: 'individual', label: 'Individual' },
          ]}
        />
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4 pb-6">
        {tab === 'guruh' && (
          <>
            {/* Guruh yakuni */}
            <div className="grid grid-cols-3 gap-2.5">
              <Card className="!p-3">
                <p className="text-[11px] text-slate-500">Sportchilar</p>
                <p className="text-xl font-bold tnum">{rows.length}</p>
              </Card>
              <Card className="!p-3">
                <p className="text-[11px] text-slate-500">O'rt. yuklama</p>
                <p className="text-xl font-bold tnum">{Math.round(groupAU / 100) / 10}k</p>
              </Card>
              <Card className="!p-3">
                <p className="text-[11px] text-slate-500">O'rt. indeks</p>
                <p className="text-xl font-bold tnum">{groupAvgIndex.toFixed(2)}</p>
              </Card>
            </div>

            {/* Haftalik yuklama taqqoslash */}
            <div>
              <SectionTitle>Haftalik yuklama (AU)</SectionTitle>
              <Card>
                <div className="h-44 -ml-3">
                  <ResponsiveContainer width="100%" height={176}>
                    <BarChart data={chart} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
                      <XAxis dataKey="name" tickLine={false} axisLine={false}
                        tick={{ fontSize: 10, fill: '#64748b' }} />
                      <YAxis tickLine={false} axisLine={false}
                        tick={{ fontSize: 10, fill: '#94a3b8' }}
                        tickFormatter={(v) => `${v / 1000}k`} />
                      <Tooltip
                        cursor={{ fill: '#f8fafc' }}
                        contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                        formatter={(v: number) => [`${v.toLocaleString('uz')} AU`, 'Haftalik']}
                        labelFormatter={(_, p) => p?.[0]?.payload?.full ?? ''}
                      />
                      <ReferenceLine y={refAU} stroke="#94a3b8" strokeDasharray="4 4" />
                      <Bar isAnimationActive={false} dataKey="au" radius={[6, 6, 0, 0]} maxBarSize={28}>
                        {chart.map((c, i) => <Cell key={i} fill={c.color} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-[11px] text-slate-500 text-center">
                  Uzuq chiziq — {refLevel} uchun bazaviy haftalik reja
                  ({refAU.toLocaleString('uz')} AU)
                </p>
              </Card>
            </div>

            {/* Tavsiyalar */}
            {needsAttention.length > 0 && (
              <Card className="!bg-amber-50 !shadow-none border border-amber-200">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle size={18} className="text-amber-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold text-amber-900 text-sm">Guruh bo'yicha tavsiyalar</p>
                    <ul className="mt-2 space-y-1.5">
                      {needsAttention.map((r) => (
                        <li key={r.athlete.id} className="text-[12.5px] text-amber-900 leading-snug">
                          <strong>{r.athlete.fullName}</strong> —{' '}
                          {r.statusLabel === 'Xavf'
                            ? 'tiklanish ko\'rsatkichi past yoki og\'riq qayd etilgan; sport shifokori ko\'rigi tavsiya etiladi.'
                            : r.statusLabel === 'Yuklama yuqori'
                              ? `haftalik yuklama rejadan ${Math.round((r.weeklyAU / r.athlete.weeklyBaseAU - 1) * 100)}% yuqori; keyingi haftada 10–20% kamaytirilsin.`
                              : r.statusLabel === 'Yuklama past'
                                ? 'yuklama rejadan sezilarli past; hajmni bosqichma-bosqich oshirish mumkin.'
                                : 'tiklanish dinamikasi kuzatuvga olinsin, yuklama saqlansin.'}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Card>
            )}
          </>
        )}

        {/* Sportchilar ro'yxati */}
        <div>
          <SectionTitle
            action={
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <Users size={13} /> {rows.length} ta
              </span>
            }
          >
            Sportchilar
          </SectionTitle>
          <div className="space-y-2">
            {rows.map((r) => {
              const tone = TONE[r.status]
              return (
                <Card
                  key={r.athlete.id}
                  className="!p-3"
                  onClick={() => { setAthlete(r.athlete.id); nav('/') }}
                >
                  <div className="flex items-center gap-3">
                    <Avatar initials={r.athlete.initials} color={r.athlete.avatarColor} size={42} />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900 text-[14px] truncate">
                        {r.athlete.fullName}
                      </p>
                      <p className="text-[11.5px] text-slate-500 tnum">
                        {r.weeklyAU.toLocaleString('uz')} AU · {r.athlete.age} yosh ·{' '}
                        indeks {r.avgIndex.toFixed(2)}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <Badge color={tone.c} bg={tone.bg}>{r.statusLabel}</Badge>
                        {r.trend !== 0 && (
                          <span
                            className={`text-[10.5px] font-semibold flex items-center gap-0.5 ${
                              r.trend > 0 ? 'text-rose-600' : 'text-emerald-600'
                            }`}
                          >
                            {r.trend > 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                            {r.trend > 0 ? '+' : ''}{r.trend}%
                          </span>
                        )}
                      </div>
                    </div>
                    <ChevronRight size={17} className="text-slate-300 shrink-0" />
                  </div>

                  {tab === 'individual' && (
                    <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-100">
                      <Mini label="RPE" value={r.avgRPE.toFixed(1)} />
                      <Mini label="Tiklanish" value={`${r.avgRecovery.toFixed(1)}/5`} />
                      <Mini label="Mashg'ulot" value={`${r.sessionsCount} ta`} />
                    </div>
                  )}
                </Card>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center">
      <p className="text-[10px] text-slate-400">{label}</p>
      <p className="text-[13px] font-bold tnum text-slate-800">{value}</p>
    </div>
  )
}
