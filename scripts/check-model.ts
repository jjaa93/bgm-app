/* Model yadrosini tekshirish (ishlab chiqish uchun) */
import { buildSeed } from '../src/lib/seed'
import {
  evaluateSession, evaluateInContext, calcSRPE, calcBGMYKI, mesocycle, sessionsInRange,
  athleteStatus, efficiency, weekStart, todayISO, addDays, sum, distributeWeek,
} from '../src/lib/model'
import type { Session } from '../src/lib/types'

const { athletes, sessions } = buildSeed()
console.log('Sportchilar:', athletes.length, '| Seanslar:', sessions.length)
console.log('Sana oralig\'i:', sessions[0].date, '→', sessions[sessions.length - 1].date)

// 1) Formula tekshiruvi — infografikadagi misol
const a = athletes[0]
const demo: Session = {
  id: 'test', athleteId: a.id, date: todayISO(),
  duration: 120, rpe: 6, avgHR: 128, intensityCoef: 4,
  recovery: 4, physicalLoad: 4, technicalLoad: 4, sleep: 4, fatigue: 2,
  technicalErrors: 2, painFlag: false, type: 'Texnika',
}
const r = evaluateSession(demo, a)
console.log('\n— Nazorat misoli (120 daq, RPE 6, int. 4, tiklanish 4) —')
console.log('  sRPE =', r.sRPE, 'AU   (kutilgan 720)')
console.log('  TL   =', r.TL, '      (kutilgan 480)')
console.log('  BGMYKI =', r.bgmyki, `(${r.interpretation.label})`)
console.log('  Qismlar:', Object.entries(r.components).map(([k, v]) => `${k}=${v.toFixed(2)}`).join(' '))
console.log('  Hissa yig\'indisi =', Object.values(r.contributions).reduce((x, y) => x + y, 0).toFixed(4))
console.log('  Zona:', r.zone.id, r.zone.name, '| Puls zonasi:', r.hrZone.id, `${r.hrPercent}% HRmax`)
console.log('  Qaror:', `${r.decision.rule}-qoida —`, r.decision.action, `(${r.decision.deltaLabel})`)

// 2) Vazn koeffitsiyentlari yig'indisi = 1
const wsum = 0.25 + 0.20 + 0.20 + 0.15 + 0.20
console.log('\n  Vazn koeffitsiyentlari yig\'indisi =', wsum, wsum === 1 ? '✓' : '✗ XATO')

// 3) Indeks har doim 0–1 oralig'ida
let min = 1, max = 0
for (const s of sessions) {
  const ath = athletes.find((x) => x.id === s.athleteId)!
  const v = calcBGMYKI(s, ath).bgmyki
  if (v < min) min = v
  if (v > max) max = v
}
console.log('  BGMYKI oralig\'i:', min.toFixed(2), '…', max.toFixed(2), min >= 0 && max <= 1 ? '✓' : '✗ XATO')

// 4) Mezotsikl
console.log('\n— 4 haftalik mezotsikl (baza 3000 AU) —')
for (const w of mesocycle(3000))
  console.log(`  ${w.week}-hafta: ${w.percentLabel.padEnd(9)} ${w.auLabel.padEnd(11)} AU  ${w.goal}`)

// 5) Haftalik taqsimot
console.log('\n— Haftalik mikrotsikl taqsimoti (3000 AU) —')
const dist = distributeWeek(3000)
console.log('  ' + dist.map((d) => `${d.short}:${d.au}`).join('  '))
console.log('  Jami:', sum(dist.map((d) => d.au)), 'AU')

// 6) Haqiqiy haftalik AU — sportchilar bo'yicha
const r7from = addDays(todayISO(), -6)
const p7from = addDays(todayISO(), -13)
console.log('\n— Guruh holati (oxirgi 7 kun) —')
for (const ath of athletes) {
  const st = athleteStatus(ath, sessions, r7from, todayISO(), p7from, addDays(todayISO(), -7))
  console.log(
    `  ${ath.fullName.padEnd(20)} ${String(st.weeklyAU).padStart(5)} AU | idx ${st.avgIndex.toFixed(2)} | RPE ${st.avgRPE} | tikl ${st.avgRecovery} | ${st.statusLabel} (${st.trend > 0 ? '+' : ''}${st.trend}%)`,
  )
}

// 7) To'liq tsikl bo'yicha haftalik AU — mezotsiklga mos kelishi
console.log('\n— Saidova Dilnoza: 4 hafta bo\'yicha haqiqiy AU —')
const mon = weekStart(todayISO())
for (let w = 3; w >= 0; w--) {
  const start = addDays(mon, -7 * w)
  const list = sessionsInRange(sessions, a.id, start, addDays(start, 6))
  const au = sum(list.map((s) => calcSRPE(s.duration, s.rpe)))
  console.log(`  ${start}: ${String(au).padStart(5)} AU  (${list.length} mashg'ulot)`)
}

// 8) Samaradorlik
const last28 = sessionsInRange(sessions, a.id, addDays(todayISO(), -27), todayISO())
console.log('\n— Samaradorlik (28 kun):', efficiency(last28, a))

// 9) Qaror algoritmining barcha 5 qoidasi ishga tushadimi
const rules = new Set<number>()
for (const s of sessions) {
  const ath = athletes.find((x) => x.id === s.athleteId)!
  rules.add(evaluateInContext(s, ath, sessions).decision.rule)
}
console.log('\n  Demo ma\'lumotda ishga tushgan qoidalar:', [...rules].sort().join(', '))
console.log('\nTekshiruv yakunlandi.')
