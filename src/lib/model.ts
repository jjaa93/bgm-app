/**
 * BGM-Yuklama — HISOBLASH YADROSI
 * ================================
 * Badiiy gimnastikachilarning mashg'ulot yuklamalarini individual-differensial
 * optimallashtirish modelining matematik apparati.
 *
 * Manba: "O'quv-mashq guruhidagi badiiy gimnastikachilarning mashg'ulot
 * yuklamalarini individual-differensial optimallashtirish modeli", 4–8-bo'limlar.
 */

import type {
  Athlete, Session, SessionResult, Zone, Interpretation,
  Decision, MicrocycleDay, MesocycleWeek, PlanBlock, AthleteStatus, StatusLevel,
} from './types'
import { getSettings } from './settings'

/* ──────────────────────────────────────────────────────────────
   1. YUKLAMA ZONALARI (infografika 5-bo'lim)
   ────────────────────────────────────────────────────────────── */

/** Joriy sozlamadagi yuklama zonalari */
export function zones(): Zone[] {
  return getSettings().zones.map((z) => ({
    id: z.id,
    name: z.name,
    rpeRange: [z.rpeMin, z.rpeMax] as [number, number],
    hrRange: [z.hrMin, z.hrMax] as [number, number],
    purpose: z.purpose,
    color: z.color,
    bg: z.bg,
  }))
}

/** RPE bo'yicha yuklama zonasini aniqlash */
export function zoneByRPE(rpe: number): Zone {
  const zs = zones()
  for (const z of zs) if (rpe <= z.rpeRange[1]) return z
  return zs[zs.length - 1]
}

/** Yoshga qarab maksimal puls: HRmax = (sozlanadigan doimiy) − yosh */
export function hrMax(age: number): number {
  return getSettings().hrMaxConst - age
}

/** %HRmax bo'yicha yuklama zonasini aniqlash (ikkilamchi tekshiruv) */
export function zoneByHR(avgHR: number, age: number): { zone: Zone; percent: number } {
  const percent = (avgHR / hrMax(age)) * 100
  const zs = zones()
  let zone: Zone = zs[zs.length - 1]
  for (const z of zs) if (percent < z.hrRange[1]) { zone = z; break }
  return { zone, percent: Math.round(percent * 10) / 10 }
}

/* ──────────────────────────────────────────────────────────────
   2. YUKLAMA HISOBLASH MEXANIZMI (infografika 4-bo'lim)
   ────────────────────────────────────────────────────────────── */

/**
 * Ichki yuklama (session-RPE usuli, Foster).
 * sRPE = Davomiylik (daq) × RPE (au)
 */
export function calcSRPE(duration: number, rpe: number): number {
  return Math.round(duration * rpe)
}

/**
 * Tashqi yuklama.
 * TL = Mashg'ulot davomiyligi (daq) × intensivlik koeffitsiyenti (1–5 ball)
 */
export function calcTL(duration: number, intensityCoef: number): number {
  return Math.round(duration * intensityCoef)
}

/** BGMYKI formulasining vazn koeffitsiyentlari (admin paneldan sozlanadi) */
export function weights() {
  return getSettings().weights
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
/** 1–5 ballni 0–1 oraliqqa keltirish */
const norm5 = (x: number) => clamp01((x - 1) / 4)

/**
 * Kompleks yuklama indeksi (BGMYKI).
 *
 *   BGMYKI = 0,25·ITL + 0,20·TL + 0,20·TJ + 0,15·JY + 0,20·TT
 *
 * Har bir tarkibiy qism 0–1 oraliqqa normallashtiriladi:
 *   ITL = sRPE / sRPE_ref         (individual mos yozuvlar yuklamasi)
 *   TL  = intensivlik / 5         (TL = davomiylik × intensivlik, davomiylikka bo'linadi)
 *   TJ  = (5 − tiklanish) / 4     (tiklanish tanqisligi: past tiklanish → yuqori yuk)
 *   JY  = (jismoniy yuklama − 1) / 4
 *   TT  = (texnik yuklama − 1) / 4
 */
export function calcBGMYKI(s: Session, athlete: Athlete) {
  const sRPE = calcSRPE(s.duration, s.rpe)
  const components = {
    ITL: clamp01(sRPE / athlete.sRPERef),
    TL: clamp01(s.intensityCoef / 5),
    TJ: clamp01((5 - s.recovery) / 4),
    JY: norm5(s.physicalLoad),
    TT: norm5(s.technicalLoad),
  }
  const w = weights()
  const contributions = {
    ITL: components.ITL * w.ITL,
    TL: components.TL * w.TL,
    TJ: components.TJ * w.TJ,
    JY: components.JY * w.JY,
    TT: components.TT * w.TT,
  }
  const bgmyki =
    contributions.ITL + contributions.TL + contributions.TJ +
    contributions.JY + contributions.TT

  return { sRPE, components, contributions, bgmyki: Math.round(bgmyki * 100) / 100 }
}

/* ──────────────────────────────────────────────────────────────
   3. INDEKS TALQINI
   ────────────────────────────────────────────────────────────── */

export function interpretIndex(bgmyki: number): Interpretation {
  const bands = getSettings().bands
  const b = bands.find((x) => bgmyki < x.max) ?? bands[bands.length - 1]
  const status: StatusLevel =
    b.label === 'Past' ? 'past'
    : b.label === 'Yuqori' ? 'diqqat'
    : b.label === 'Haddan tashqari' ? 'yuqori'
    : 'optimal'
  return { label: b.label, status, color: b.color, bg: b.bg, description: b.description }
}

/* ──────────────────────────────────────────────────────────────
   4. QAROR QABUL QILISH ALGORITMI (infografika 8-bo'lim)
   "Agar ... unda ..." qoidalari. Tartib muhim: yuqoridagi qoida ustun.
   ────────────────────────────────────────────────────────────── */

export function decide(s: Session, prevErrors = 0): Decision {
  const F = getSettings().decisionFactors
  const recoveryLow = s.recovery <= 2
  const recoveryMid = s.recovery === 3
  const recoveryGood = s.recovery >= 4
  const errorsUp = s.technicalErrors > prevErrors && s.technicalErrors >= 3
  const technicalGood = s.technicalErrors <= 2

  // 5-qoida: tiklanish past + og'riq/charchoq belgisi → eng yuqori ustuvorlik
  if ((recoveryLow && (s.painFlag || s.fatigue >= 4)) || s.painFlag) {
    return {
      rule: 5,
      condition: 'Tiklanish past + og\'riq/charchoq belgisi',
      action: 'Yuqori intensiv yuklama berilmaydi, tibbiy mutaxassis bahosi talab qilinadi',
      factor: F.r5,
      deltaLabel: 'To\'xtatiladi',
      severity: 'critical',
      recommendations: [
        'Yuqori intensivlikdagi mashqlar to\'liq to\'xtatilsin',
        'Sport shifokori ko\'rigidan o\'tkazilsin',
        'Faqat yengil tiklanish va cho\'zilish mashqlari bajarilsin',
        'Og\'riq yo\'qolgunga qadar musobaqa mashqlari qoldirilsin',
      ],
    }
  }

  // 4-qoida: RPE ≥8 + texnik xatolar ko'paygan
  if (s.rpe >= 8 && errorsUp) {
    return {
      rule: 4,
      condition: 'RPE ≥ 8 + texnik xatolar ko\'paygan',
      action: 'Jismoniy yuklama kamaytiriladi, texnik mashqlar qoldiriladi',
      factor: F.r4,
      deltaLabel: `−${Math.round((1 - F.r4) * 100)}%`,
      severity: 'danger',
      recommendations: [
        'Jismoniy yuklama 20% ga kamaytirilsin',
        'Murakkab texnik elementlar vaqtincha to\'xtatilsin',
        'Element bo\'laklarga bo\'lib, sekin sur\'atda takrorlansin',
        'Video tahlil orqali xato sabablari aniqlansin',
      ],
    }
  }

  // 3-qoida: RPE ≥8 + tiklanish pasaygan
  if (s.rpe >= 8 && (recoveryLow || recoveryMid)) {
    return {
      rule: 3,
      condition: 'RPE ≥ 8 + tiklanish pasaygan',
      action: 'Yuklama 10–20% kamaytiriladi',
      factor: F.r3,
      deltaLabel: `−${Math.round((1 - F.r3) * 100)}%`,
      severity: 'warning',
      recommendations: [
        'Keyingi mashg\'ulot yuklamasi 15% ga kamaytirilsin',
        'Tiklanish muolajalari (massaj, kontrast dush) qo\'shilsin',
        'Uyqu davomiyligi 8–9 soatga yetkazilsin',
        'Z1–Z2 zonalarida ishlansin',
      ],
    }
  }

  // 2-qoida: RPE 6–7 + tiklanish o'rtacha
  if (s.rpe >= 6 && s.rpe <= 7) {
    return {
      rule: 2,
      condition: 'RPE 6–7 + tiklanish o\'rtacha',
      action: 'Yuklama saqlanadi',
      factor: F.r2,
      deltaLabel: F.r2 === 1 ? 'O\'zgarishsiz' : `${F.r2 > 1 ? '+' : '−'}${Math.round(Math.abs(F.r2 - 1) * 100)}%`,
      severity: 'neutral',
      recommendations: [
        'Yuklama hajmi joriy darajada saqlansin',
        'Texnik elementlar ustida ishlash davom ettirilsin',
        'Tiklanish ko\'rsatkichlari kundalik nazoratda bo\'lsin',
      ],
    }
  }

  // 1-qoida: RPE ≤5 + tiklanish yaxshi + texnik sifat yaxshi
  if (s.rpe <= 5 && recoveryGood && technicalGood) {
    return {
      rule: 1,
      condition: 'RPE ≤ 5 + tiklanish yaxshi + texnik sifat yaxshi',
      action: 'Yuklama 5–10% oshiriladi',
      factor: F.r1,
      deltaLabel: `+${Math.round((F.r1 - 1) * 100)}%`,
      severity: 'success',
      recommendations: [
        'Keyingi mashg\'ulotda yuklama 7–10% ga oshirilsin',
        'Kombinatsiya mashqlari hajmi kengaytirilsin',
        'Yangi texnik element o\'rganishga kirishilsin',
      ],
    }
  }

  // Standart holat
  return {
    rule: 2,
    condition: 'Ko\'rsatkichlar me\'yoriy oraliqda',
    action: 'Yuklama saqlanadi',
    factor: F.r2,
    deltaLabel: 'O\'zgarishsiz',
    severity: 'neutral',
    recommendations: [
      'Joriy yuklama rejasi davom ettirilsin',
      'Monitoring kartasi muntazam to\'ldirib borilsin',
    ],
  }
}

/* ──────────────────────────────────────────────────────────────
   5. SEANSNI TO'LIQ HISOBLASH
   ────────────────────────────────────────────────────────────── */

/**
 * Seansni tarix kontekstida baholaydi: oldingi mashg'ulotdagi texnik xatolar
 * soni avtomatik topiladi (qaror algoritmining 4-qoidasi uchun zarur).
 */
export function evaluateInContext(
  s: Session,
  athlete: Athlete,
  all: Session[],
): SessionResult {
  const prev = all
    .filter((x) => x.athleteId === s.athleteId && x.date < s.date)
    .sort((a, b) => a.date.localeCompare(b.date))
    .pop()
  return evaluateSession(s, athlete, prev?.technicalErrors ?? s.technicalErrors)
}

export function evaluateSession(
  s: Session,
  athlete: Athlete,
  prevErrors = 0,
): SessionResult {
  const { sRPE, components, contributions, bgmyki } = calcBGMYKI(s, athlete)
  const TL = calcTL(s.duration, s.intensityCoef)
  const zone = zoneByRPE(s.rpe)
  const hr = zoneByHR(s.avgHR, athlete.age)

  return {
    sRPE,
    TL,
    bgmyki,
    components,
    contributions,
    zone,
    hrZone: hr.zone,
    hrPercent: hr.percent,
    interpretation: interpretIndex(bgmyki),
    decision: decide(s, prevErrors),
  }
}

/* ──────────────────────────────────────────────────────────────
   6. HAFTALIK MIKROTSIKL (infografika 6-bo'lim)
   ────────────────────────────────────────────────────────────── */

export function microcycle(): MicrocycleDay[] {
  return getSettings().micro.map((d) => ({ ...d }))
}

/* ──────────────────────────────────────────────────────────────
   7. 4 HAFTALIK MEZOTSIKL — 3+1 modeli (infografika 7-bo'lim)
   ────────────────────────────────────────────────────────────── */

/** Mezotsikl boshlanish nuqtasi (dushanba). Barcha hisoblar shu nuqtadan yuritiladi. */
export const CYCLE_ANCHOR = '2026-01-05'

/** Berilgan haftaning (dushanba sanasi) 4 haftalik tsikldagi tartibi: 0..3 */
export function mesocycleWeekIndex(mondayISO: string): number {
  const ms = new Date(mondayISO + 'T00:00:00').getTime()
            - new Date(CYCLE_ANCHOR + 'T00:00:00').getTime()
  const w = Math.floor(ms / (7 * 864e5))
  return ((w % 4) + 4) % 4
}

export function mesocycle(baseAU = 3000): MesocycleWeek[] {
  return getSettings().meso.map((w) => {
    const au = Math.round(baseAU * w.percent)
    // "70–80%" kabi oraliq yorliqdan ikki chekka qiymat chiqariladi
    const m = w.percentLabel.match(/(\d+)\s*[–-]\s*(\d+)\s*%/)
    const auLabel = m
      ? `${Math.round(baseAU * (+m[1] / 100))}–${Math.round(baseAU * (+m[2] / 100))}`
      : `${au}`
    return { week: w.week, percentLabel: w.percentLabel, percent: w.percent, au, auLabel, goal: w.goal, color: w.color }
  })
}

/* ──────────────────────────────────────────────────────────────
   8. MASHG'ULOT TARKIBI (haftalik reja ekrani)
   ────────────────────────────────────────────────────────────── */

export function composition(): Omit<PlanBlock, 'minutes'>[] {
  return getSettings().composition.map((c) => ({ ...c }))
}

export function planBlocks(totalMinutes: number): PlanBlock[] {
  return composition().map((b) => ({
    ...b,
    minutes: Math.round((totalMinutes * b.percent) / 100),
  }))
}

/** Haftalik yuklamani kunlarga taqsimlash */
export function distributeWeek(weeklyAU: number) {
  return microcycle().map((d) => ({
    ...d,
    au: Math.round(weeklyAU * d.share),
  }))
}

/* ──────────────────────────────────────────────────────────────
   9. GURUH VA DAVR BO'YICHA TAHLIL
   ────────────────────────────────────────────────────────────── */

export const avg = (xs: number[]) =>
  xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

/** Sana oralig'idagi seanslar */
export function sessionsInRange(sessions: Session[], athleteId: string, from: string, to: string) {
  return sessions
    .filter((s) => s.athleteId === athleteId && s.date >= from && s.date <= to)
    .sort((a, b) => a.date.localeCompare(b.date))
}

/** Sportchining davr bo'yicha umumiy holati — murabbiy paneli uchun */
export function athleteStatus(
  athlete: Athlete,
  sessions: Session[],
  from: string,
  to: string,
  prevFrom?: string,
  prevTo?: string,
): AthleteStatus {
  const list = sessionsInRange(sessions, athlete.id, from, to)
  const weeklyAU = sum(list.map((s) => calcSRPE(s.duration, s.rpe)))
  const avgIndex = avg(list.map((s) => calcBGMYKI(s, athlete).bgmyki))
  const avgRPE = avg(list.map((s) => s.rpe))
  const avgRecovery = avg(list.map((s) => s.recovery))

  let trend = 0
  if (prevFrom && prevTo) {
    const prev = sessionsInRange(sessions, athlete.id, prevFrom, prevTo)
    const prevAU = sum(prev.map((s) => calcSRPE(s.duration, s.rpe)))
    if (prevAU > 0) trend = Math.round(((weeklyAU - prevAU) / prevAU) * 100)
  }

  // Holat bahosi: indeks, tiklanish va haftalik AU ning bazaga nisbati
  const ratio = athlete.weeklyBaseAU ? weeklyAU / athlete.weeklyBaseAU : 0
  const T = getSettings().statusThresholds
  let status: StatusLevel = 'optimal'
  let statusLabel = 'Optimal'
  if (list.some((s) => s.painFlag) || avgRecovery < T.riskRecovery) {
    status = 'yuqori'; statusLabel = 'Xavf'
  } else if (ratio > T.highRatio || avgIndex >= T.highIndex) {
    status = 'yuqori'; statusLabel = 'Yuklama yuqori'
  } else if (ratio > T.attentionRatio || avgRecovery < T.attentionRecovery || avgIndex >= T.attentionIndex) {
    status = 'diqqat'; statusLabel = 'Diqqat'
  } else if (ratio < T.lowRatio) {
    status = 'past'; statusLabel = 'Yuklama past'
  }

  return {
    athlete,
    weeklyAU,
    avgIndex: Math.round(avgIndex * 100) / 100,
    avgRPE: Math.round(avgRPE * 10) / 10,
    avgRecovery: Math.round(avgRecovery * 10) / 10,
    status,
    statusLabel,
    sessionsCount: list.length,
    trend,
  }
}

/* ──────────────────────────────────────────────────────────────
   10. SAMARADORLIK KO'RSATKICHLARI (hisobot ekrani)
   ────────────────────────────────────────────────────────────── */

export function efficiency(sessions: Session[], athlete: Athlete) {
  if (!sessions.length) return { technical: 0, recovery: 0, adaptation: 0 }

  // Texnik sifat: xatolar soni kamaygani sari ko'rsatkich oshadi (0 xato = 100%)
  const avgErrors = avg(sessions.map((s) => s.technicalErrors))
  const technical = Math.round(clamp01(1 - avgErrors / 8) * 100)

  // Tiklanish: tiklanish va uyqu ballarining o'rtachasi
  const rec = avg(sessions.map((s) => (s.recovery + s.sleep) / 2))
  const recovery = Math.round(((rec - 1) / 4) * 100)

  // Moslashuv: indeks optimal zonadan (0,50–0,75) chetlashishi qancha kam bo'lsa, shuncha yuqori
  const idx = sessions.map((s) => calcBGMYKI(s, athlete).bgmyki)
  const dev = avg(idx.map((v) => (v < 0.5 ? 0.5 - v : v > 0.75 ? v - 0.75 : 0)))
  const adaptation = Math.round(clamp01(1 - dev / 0.4) * 100)

  return { technical, recovery, adaptation }
}

/* ──────────────────────────────────────────────────────────────
   11. YORDAMCHI FUNKSIYALAR
   ────────────────────────────────────────────────────────────── */

export const UZ_DAYS_SHORT = ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh']
export const UZ_MONTHS = [
  'yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun',
  'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr',
]

export function fmtDate(iso: string): string {
  const d = new Date(iso + 'T00:00:00')
  return `${d.getDate()}-${UZ_MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

export function fmtDateShort(iso: string): string {
  const d = new Date(iso + 'T00:00:00')
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function dayNameShort(iso: string): string {
  return UZ_DAYS_SHORT[new Date(iso + 'T00:00:00').getDay()]
}

/** Date → 'YYYY-MM-DD' mahalliy vaqt bo'yicha (UTC siljishisiz) */
export function toISO(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function addDays(iso: string, n: number): string {
  const d = new Date(iso + 'T00:00:00')
  d.setDate(d.getDate() + n)
  return toISO(d)
}

export function todayISO(): string {
  return toISO(new Date())
}

/** Berilgan sanadagi haftaning dushanbasi */
export function weekStart(iso: string): string {
  const d = new Date(iso + 'T00:00:00')
  const dow = (d.getDay() + 6) % 7 // dushanba = 0
  return addDays(iso, -dow)
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
}
