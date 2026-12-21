/**
 * Demo ma'lumotlar generatori.
 * 8 ta sportchi × 4 haftalik mezotsikl (3+1 modeli) bo'yicha mashg'ulot tarixi.
 * Generator determinlashtirilgan (seed = sportchi indeksi), shuning uchun
 * har safar bir xil ma'lumot hosil bo'ladi — himoya va taqdimot uchun qulay.
 */

import type { Athlete, Session, SessionType } from './types'
import { microcycle, mesocycle, mesocycleWeekIndex, addDays, weekStart, todayISO } from './model'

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

const AVATARS = ['#2543e8', '#db2777', '#0891b2', '#7c3aed', '#ea580c', '#059669', '#d946ef', '#0284c7']

interface Spec {
  fullName: string
  age: number
  level: Athlete['level']
  /** Sportchi profili: yuklamaga javob tipi */
  profile: 'optimal' | 'yuqori' | 'past' | 'diqqat'
}

const SPECS: Spec[] = [
  { fullName: 'Saidova Dilnoza',     age: 14, level: '1-daraja', profile: 'optimal' },
  { fullName: 'Rahimova Malika',     age: 13, level: '2-daraja', profile: 'diqqat' },
  { fullName: 'To\'xtayeva Zilola',  age: 15, level: '1-daraja', profile: 'optimal' },
  { fullName: 'Azimova Sevinch',     age: 14, level: 'NSU',      profile: 'yuqori' },
  { fullName: 'Karimova Lola',       age: 13, level: '2-daraja', profile: 'optimal' },
  { fullName: 'Yusupova Nilufar',    age: 15, level: 'NSU',      profile: 'optimal' },
  { fullName: 'Nazarova Shahlo',     age: 12, level: '3-daraja', profile: 'past' },
  { fullName: 'Ergasheva Madina',    age: 14, level: '1-daraja', profile: 'diqqat' },
]

function initials(name: string) {
  const p = name.trim().split(/\s+/)
  return ((p[0]?.[0] ?? '') + (p[1]?.[0] ?? '')).toUpperCase()
}

export function buildAthletes(): Athlete[] {
  const year = new Date().getFullYear()
  return SPECS.map((s, i) => ({
    id: `a${i + 1}`,
    fullName: s.fullName,
    birthYear: year - s.age,
    age: s.age,
    group: 'O\'quv-mashq guruhi',
    level: s.level,
    restingHR: 60 + Math.round(rng(100 + i)() * 10),
    // Individual mos yozuvlar: yoshi va darajasiga qarab
    sRPERef: s.level === 'NSU' || s.level === 'SU' ? 1100 : s.level === '1-daraja' ? 1000 : 900,
    weeklyBaseAU:
      s.level === 'NSU' || s.level === 'SU' ? 4000
      : s.level === '1-daraja' ? 3600
      : s.level === '2-daraja' ? 3200
      : 2800,
    avatarColor: AVATARS[i % AVATARS.length],
    initials: initials(s.fullName),
  }))
}

/** Kun turiga mos mashg'ulot turi */
const DAY_TYPE: SessionType[] = [
  'Texnika', 'MJT', 'Xoreografiya', 'Kombinatsiya', 'MJT', 'Musobaqa modeli', 'Tiklanish',
]

/** Kun bo'yicha bazaviy RPE (mikrotsikldan) */
const DAY_RPE = [5.5, 7, 3.5, 6.5, 5.5, 7.5, 0]

/** Profil bo'yicha tuzatishlar */
const PROFILE_ADJ = {
  optimal: { rpe: 0,    rec: 0,    dur: 0,   err: 0 },
  diqqat:  { rpe: +0.8, rec: -0.7, dur: +8,  err: +1 },
  yuqori:  { rpe: +1.6, rec: -1.4, dur: +18, err: +2 },
  past:    { rpe: -1.2, rec: +0.4, dur: -20, err: +1 },
} as const

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/**
 * 4 haftalik mezotsikl bo'yicha seanslar yaratadi.
 * Oxirgi hafta — joriy hafta (bugungi kungacha).
 */
export function buildSessions(athletes: Athlete[]): Session[] {
  const out: Session[] = []
  const today = todayISO()
  const thisWeekMonday = weekStart(today)
  // 4-haftalik tsikl: 3 hafta oldindan + joriy hafta
  const cycleStart = addDays(thisWeekMonday, -21)
  const weeks = mesocycle()

  athletes.forEach((ath, ai) => {
    const rand = rng(2026 + ai * 977)
    const adj = PROFILE_ADJ[SPECS[ai].profile]

    for (let wi = 0; wi < 4; wi++) {
      const weekMonday = addDays(cycleStart, wi * 7)
      // Hafta foizi taqvim bo'yicha aniqlanadi — ilovadagi reja bilan bir xil
      const w = weeks[mesocycleWeekIndex(weekMonday)]

      microcycle().forEach((day, di) => {
        if (day.rest) return
        const date = addDays(weekMonday, di)
        if (date > today) return // kelajak sanalar yaratilmaydi

        const jitter = (k: number) => (rand() - 0.5) * 2 * k

        // Haftalik yuklama foizi RPE va davomiylikka ta'sir qiladi
        const wf = w.percent

        const rpe = clamp(Math.round(DAY_RPE[di] * (0.88 + wf * 0.14) + adj.rpe + jitter(0.8)), 1, 10)

        // Davomiylik rejalashtirilgan yuklamadan kelib chiqadi:
        //   kunlik maqsad AU = haftalik baza × hafta foizi × kun ulushi
        //   davomiylik = maqsad AU / RPE  (sRPE = davomiylik × RPE formulasining teskarisi)
        // Shu tufayli haqiqiy haftalik AU mezotsikl rejasiga mos tushadi.
        const targetAU = ath.weeklyBaseAU * wf * day.share
        const rawDur = (targetAU / Math.max(rpe, 1)) * (1 + jitter(0.07)) + adj.dur
        const duration = clamp(Math.round(rawDur / 5), 12, 36) * 5
        const intensityCoef = clamp(Math.round(rpe / 2.2 + jitter(0.5)), 1, 5)
        const recovery = clamp(Math.round(4.2 - (wf - 0.9) * 2.5 + adj.rec + jitter(0.6)), 1, 5)
        const sleep = clamp(Math.round(recovery + jitter(0.9)), 1, 5)
        const fatigue = clamp(Math.round(6 - recovery + jitter(0.6)), 1, 5)
        const physicalLoad = clamp(Math.round(rpe / 2.1 + jitter(0.5)), 1, 5)
        const technicalLoad = clamp(
          Math.round((DAY_TYPE[di] === 'Texnika' || DAY_TYPE[di] === 'Kombinatsiya' ? 4.2 : 2.8) + jitter(0.7)),
          1, 5,
        )
        const technicalErrors = clamp(
          Math.round(3 + (rpe - 5) * 0.55 + adj.err + jitter(1.2) - recovery * 0.35),
          0, 9,
        )
        // Maksimal pulsning foizi zonaga mos keladi
        const hrMaxV = 220 - ath.age
        const hrPct = rpe <= 3 ? 0.56 : rpe <= 5 ? 0.68 : rpe <= 7 ? 0.82 : 0.92
        const avgHR = Math.round(hrMaxV * (hrPct + jitter(0.02)))

        const painFlag =
          SPECS[ai].profile === 'yuqori' && wi === 2 && di === 5 ? true : rand() < 0.012

        out.push({
          id: `s_${ath.id}_${date}`,
          athleteId: ath.id,
          date,
          duration,
          rpe,
          avgHR,
          intensityCoef,
          recovery,
          physicalLoad,
          technicalLoad,
          sleep,
          fatigue,
          technicalErrors,
          painFlag,
          type: DAY_TYPE[di],
        })
      })
    }
  })

  return out.sort((a, b) => a.date.localeCompare(b.date))
}

export function buildSeed() {
  const athletes = buildAthletes()
  return { athletes, sessions: buildSessions(athletes) }
}


/**
 * Bitta sportchi uchun namunaviy mashg'ulot tarixi.
 * Yangi ro'yxatdan o'tgan foydalanuvchi ekranlarni bo'sh ko'rmasligi uchun.
 */
export function buildSessionsForAthlete(ath: Athlete, weeksBack = 2): Session[] {
  const out: Session[] = []
  const today = todayISO()
  const thisMonday = weekStart(today)
  const start = addDays(thisMonday, -7 * (weeksBack - 1))
  const weeks = mesocycle()
  const rand = rng(ath.id.split('').reduce((a, c) => a + c.charCodeAt(0), 7))

  for (let wi = 0; wi < weeksBack; wi++) {
    const weekMonday = addDays(start, wi * 7)
    const w = weeks[mesocycleWeekIndex(weekMonday)]

    microcycle().forEach((day, di) => {
      if (day.rest) return
      const date = addDays(weekMonday, di)
      if (date > today) return

      const jitter = (k: number) => (rand() - 0.5) * 2 * k
      const rpe = clamp(Math.round(DAY_RPE[di] * (0.88 + w.percent * 0.14) + jitter(0.8)), 1, 10)
      const targetAU = ath.weeklyBaseAU * w.percent * day.share
      const duration = clamp(Math.round((targetAU / Math.max(rpe, 1)) * (1 + jitter(0.07)) / 5), 12, 36) * 5
      const recovery = clamp(Math.round(4.2 - (w.percent - 0.9) * 2.5 + jitter(0.6)), 1, 5)
      const hrMaxV = 220 - ath.age
      const hrPct = rpe <= 3 ? 0.56 : rpe <= 5 ? 0.68 : rpe <= 7 ? 0.82 : 0.92

      out.push({
        id: `s_${ath.id}_${date}`,
        athleteId: ath.id,
        date,
        duration,
        rpe,
        avgHR: Math.round(hrMaxV * (hrPct + jitter(0.02))),
        intensityCoef: clamp(Math.round(rpe / 2.2 + jitter(0.5)), 1, 5),
        recovery,
        physicalLoad: clamp(Math.round(rpe / 2.1 + jitter(0.5)), 1, 5),
        technicalLoad: clamp(Math.round((DAY_TYPE[di] === 'Texnika' ? 4.2 : 2.8) + jitter(0.7)), 1, 5),
        sleep: clamp(Math.round(recovery + jitter(0.9)), 1, 5),
        fatigue: clamp(Math.round(6 - recovery + jitter(0.6)), 1, 5),
        technicalErrors: clamp(Math.round(3 + (rpe - 5) * 0.55 + jitter(1.2) - recovery * 0.35), 0, 9),
        painFlag: false,
        type: DAY_TYPE[di],
      })
    })
  }
  return out.sort((a, b) => a.date.localeCompare(b.date))
}

/** Yangi sportchi yozuvini yaratish */
export function makeAthlete(
  fullName: string, age: number, level: Athlete['level'], group = "O'quv-mashq guruhi",
): Athlete {
  const year = new Date().getFullYear()
  const id = 'a_' + Math.random().toString(36).slice(2, 9)
  const base: Record<string, number> = { '3-daraja': 2800, '2-daraja': 3200, '1-daraja': 3600, NSU: 4000, SU: 4200 }
  const ref: Record<string, number> = { '3-daraja': 900, '2-daraja': 900, '1-daraja': 1000, NSU: 1100, SU: 1100 }
  return {
    id,
    fullName: fullName.trim(),
    birthYear: year - age,
    age,
    group,
    level,
    restingHR: 64,
    sRPERef: ref[level] ?? 1000,
    weeklyBaseAU: base[level] ?? 3200,
    avatarColor: AVATARS[Math.floor(Math.random() * AVATARS.length)],
    initials: initials(fullName),
  }
}
