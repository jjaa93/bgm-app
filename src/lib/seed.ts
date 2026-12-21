/**
 * Demo ma'lumotlar generatori.
 *
 * Guruh: 10–12 yoshli badiiy gimnastikachilar, o'quv-mashq guruhi.
 * Rejim: haftasiga 4 ta mashg'ulot (dushanba, seshanba, payshanba, juma),
 *        har biri 1 soat 35 daqiqa (95 daqiqa).
 *
 * Davomiylik qat'iy bo'lgani uchun yuklama farqi RPE orqali beriladi:
 *   sRPE = 95 × RPE,  shuning uchun  RPE = maqsadli AU / 95.
 *
 * Generator determinlashtirilgan — ma'lumot har safar bir xil chiqadi.
 */

import type { Athlete, Session, SessionType } from './types'
import { microcycle, mesocycle, mesocycleWeekIndex, addDays, weekStart, todayISO } from './model'
import { getSettings } from './settings'

/** Determinlashtirilgan pseudo-tasodifiy generator (mulberry32) */
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const AVATARS = ['#db2777', '#db2777', '#0891b2', '#7c3aed', '#ea580c', '#059669', '#d946ef', '#0284c7']

interface Spec {
  fullName: string
  age: number
  level: Athlete['level']
  /** Yuklamaga javob berish tipi */
  profile: 'optimal' | 'yuqori' | 'past' | 'diqqat'
}

const SPECS: Spec[] = [
  { fullName: 'Saidova Dilnoza',     age: 12, level: '2-daraja', profile: 'optimal' },
  { fullName: 'Rahimova Malika',     age: 11, level: '3-daraja', profile: 'diqqat' },
  { fullName: 'To\u2018xtayeva Zilola', age: 12, level: '1-daraja', profile: 'optimal' },
  { fullName: 'Azimova Sevinch',     age: 12, level: '2-daraja', profile: 'yuqori' },
  { fullName: 'Karimova Lola',       age: 10, level: '3-daraja', profile: 'optimal' },
  { fullName: 'Yusupova Nilufar',    age: 11, level: '2-daraja', profile: 'optimal' },
  { fullName: 'Nazarova Shahlo',     age: 10, level: '3-daraja', profile: 'past' },
  { fullName: 'Ergasheva Madina',    age: 11, level: '2-daraja', profile: 'diqqat' },
]

function initials(name: string) {
  const p = name.trim().split(/\s+/)
  return ((p[0]?.[0] ?? '') + (p[1]?.[0] ?? '')).toUpperCase()
}

export function buildAthletes(): Athlete[] {
  const st = getSettings()
  const year = new Date().getFullYear()
  return SPECS.map((s, i) => ({
    id: `a${i + 1}`,
    fullName: s.fullName,
    birthYear: year - s.age,
    age: s.age,
    group: 'O\u2018quv-mashq guruhi',
    level: s.level,
    restingHR: 70 + Math.round(rng(100 + i)() * 10),
    sRPERef: st.sRPERef[s.level] ?? 760,
    weeklyBaseAU: st.baseAU[s.level] ?? 2200,
    avatarColor: AVATARS[i % AVATARS.length],
    initials: initials(s.fullName),
  }))
}

/**
 * Hafta kunlariga mos mashg'ulot turi.
 * Indeks: 0 = dushanba … 6 = yakshanba. Dam olish kunlari ishlatilmaydi.
 */
const DAY_TYPE: SessionType[] = [
  'Texnika',       // Du — UJT + texnika asoslari
  'MJT',           // Se — maxsus jismoniy tayyorgarlik + element
  'Tiklanish',     // Ch — dam olish
  'Xoreografiya',  // Pa — xoreografiya + egiluvchanlik
  'Kombinatsiya',  // Ju — kombinatsiya + nazorat
  'Tiklanish',     // Sh — dam olish
  'Tiklanish',     // Ya — dam olish
]

/** Profil bo'yicha tuzatishlar */
const PROFILE_ADJ = {
  optimal: { rpe: 0,    rec: 0,    err: 0 },
  diqqat:  { rpe: +0.7, rec: -0.7, err: +1 },
  yuqori:  { rpe: +1.4, rec: -1.4, err: +2 },
  past:    { rpe: -1.0, rec: +0.4, err: +1 },
} as const

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** Bitta kun uchun seans yaratish — umumiy mantiq */
function makeSession(
  ath: Athlete,
  date: string,
  dayIndex: number,
  share: number,
  weekPercent: number,
  rand: () => number,
  adj: { rpe: number; rec: number; err: number },
  painFlag = false,
): Session {
  const minutes = getSettings().sessionMinutes
  const jitter = (k: number) => (rand() - 0.5) * 2 * k

  // Davomiylik qat'iy, shuning uchun RPE maqsadli yuklamadan chiqariladi
  const targetAU = ath.weeklyBaseAU * weekPercent * share
  const rpe = clamp(Math.round(targetAU / minutes + adj.rpe + jitter(0.4)), 1, 10)

  const recovery = clamp(Math.round(4.3 - (weekPercent - 0.9) * 2.5 + adj.rec + jitter(0.6)), 1, 5)
  const hrMaxV = getSettings().hrMaxConst - ath.age
  const hrPct = rpe <= 3 ? 0.56 : rpe <= 5 ? 0.68 : rpe <= 7 ? 0.82 : 0.91

  return {
    id: `s_${ath.id}_${date}`,
    athleteId: ath.id,
    date,
    duration: minutes,
    rpe,
    avgHR: Math.round(hrMaxV * (hrPct + jitter(0.02))),
    intensityCoef: clamp(Math.round(rpe / 2.2 + jitter(0.5)), 1, 5),
    recovery,
    physicalLoad: clamp(Math.round(rpe / 2.1 + jitter(0.5)), 1, 5),
    technicalLoad: clamp(
      Math.round((DAY_TYPE[dayIndex] === 'Texnika' || DAY_TYPE[dayIndex] === 'Kombinatsiya' ? 4 : 2.8) + jitter(0.7)),
      1, 5,
    ),
    sleep: clamp(Math.round(recovery + jitter(0.9)), 1, 5),
    fatigue: clamp(Math.round(6 - recovery + jitter(0.6)), 1, 5),
    technicalErrors: clamp(Math.round(3 + (rpe - 5) * 0.55 + adj.err + jitter(1.2) - recovery * 0.35), 0, 9),
    painFlag,
    type: DAY_TYPE[dayIndex],
  }
}

/** 4 haftalik mezotsikl bo'yicha butun guruh uchun seanslar */
export function buildSessions(athletes: Athlete[]): Session[] {
  const out: Session[] = []
  const today = todayISO()
  const cycleStart = addDays(weekStart(today), -21)
  const weeks = mesocycle()
  const micro = microcycle()

  athletes.forEach((ath, ai) => {
    const rand = rng(2026 + ai * 977)
    const adj = PROFILE_ADJ[SPECS[ai].profile]

    for (let wi = 0; wi < 4; wi++) {
      const weekMonday = addDays(cycleStart, wi * 7)
      const w = weeks[mesocycleWeekIndex(weekMonday)]

      micro.forEach((day, di) => {
        if (day.rest) return
        const date = addDays(weekMonday, di)
        if (date > today) return

        // Bitta sportchida uchinchi haftada og'riq belgisi — 5-qoidani ko'rsatish uchun
        const pain = SPECS[ai].profile === 'yuqori' && wi === 2 && di === 4
        out.push(makeSession(ath, date, di, day.share, w.percent, rand, adj, pain))
      })
    }
  })

  return out.sort((a, b) => a.date.localeCompare(b.date))
}

/**
 * Bitta sportchi uchun namunaviy tarix —
 * yangi ro'yxatdan o'tgan foydalanuvchi ekranlarni bo'sh ko'rmasligi uchun.
 */
export function buildSessionsForAthlete(ath: Athlete, weeksBack = 2): Session[] {
  const out: Session[] = []
  const today = todayISO()
  const start = addDays(weekStart(today), -7 * (weeksBack - 1))
  const weeks = mesocycle()
  const micro = microcycle()
  const rand = rng(ath.id.split('').reduce((a, c) => a + c.charCodeAt(0), 7))
  const adj = PROFILE_ADJ.optimal

  for (let wi = 0; wi < weeksBack; wi++) {
    const weekMonday = addDays(start, wi * 7)
    const w = weeks[mesocycleWeekIndex(weekMonday)]

    micro.forEach((day, di) => {
      if (day.rest) return
      const date = addDays(weekMonday, di)
      if (date > today) return
      out.push(makeSession(ath, date, di, day.share, w.percent, rand, adj))
    })
  }
  return out.sort((a, b) => a.date.localeCompare(b.date))
}

/** Yangi sportchi yozuvini yaratish */
export function makeAthlete(
  fullName: string, age: number, level: Athlete['level'],
  group = 'O\u2018quv-mashq guruhi',
): Athlete {
  const st = getSettings()
  const year = new Date().getFullYear()
  return {
    id: 'a_' + Math.random().toString(36).slice(2, 9),
    fullName: fullName.trim(),
    birthYear: year - age,
    age,
    group,
    level,
    restingHR: 74,
    sRPERef: st.sRPERef[level] ?? 760,
    weeklyBaseAU: st.baseAU[level] ?? 2200,
    avatarColor: AVATARS[Math.floor(Math.random() * AVATARS.length)],
    initials: initials(fullName),
  }
}

export function buildSeed() {
  const athletes = buildAthletes()
  return { athletes, sessions: buildSessions(athletes) }
}
