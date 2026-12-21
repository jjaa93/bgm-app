/**
 * BGM-Yuklama — ma'lumot turlari
 * Badiiy gimnastikachilarning mashg'ulot yuklamalarini
 * individual-differensial optimallashtirish tizimi
 */

/** Sportchi darajasi */
export type SportLevel = '1-daraja' | '2-daraja' | '3-daraja' | 'NSU' | 'SU'

/** Foydalanuvchi roli */
export type Role = 'sportchi' | 'murabbiy'

/** Yuklama zonasi */
export type ZoneId = 'Z1' | 'Z2' | 'Z3' | 'Z4'

/** Umumiy holat bahosi */
export type StatusLevel = 'optimal' | 'diqqat' | 'yuqori' | 'past'

/** Sportchi */
export interface Athlete {
  id: string
  fullName: string
  birthYear: number
  age: number
  group: string
  level: SportLevel
  /** Dam olishdagi yurak urish chastotasi (urish/min) */
  restingHR: number
  /** Individual mos yozuvlar: bitta mashg'ulot uchun maksimal sRPE (AU) */
  sRPERef: number
  /** Haftalik bazaviy yuklama (AU) — mezotsikl hisobi uchun */
  weeklyBaseAU: number
  avatarColor: string
  initials: string
}

/** Bitta mashg'ulot seansi — kiritiladigan xom ma'lumot */
export interface Session {
  id: string
  athleteId: string
  /** ISO sana: YYYY-MM-DD */
  date: string
  /** Mashg'ulot davomiyligi (daqiqa) */
  duration: number
  /** Subyektiv zo'riqish bahosi, Borg CR-10 shkalasi (0–10) */
  rpe: number
  /** O'rtacha yurak urish chastotasi (urish/min) */
  avgHR: number
  /** Intensivlik koeffitsiyenti (1–5 ball) — tashqi yuklama uchun */
  intensityCoef: number
  /** Tiklanish darajasi (1–5): 5 = to'liq tiklangan */
  recovery: number
  /** Jismoniy yuklama bahosi (1–5) */
  physicalLoad: number
  /** Texnik yuklama bahosi (1–5) */
  technicalLoad: number
  /** Uyqu sifati (1–5) */
  sleep: number
  /** Charchoq darajasi (1–5): 5 = juda charchagan */
  fatigue: number
  /** Texnik xatolar soni (ekspert bahosi) */
  technicalErrors: number
  /** Og'riq yoki shikastlanish belgisi bormi */
  painFlag: boolean
  /** Mashg'ulot turi */
  type: SessionType
  note?: string
}

export type SessionType =
  | 'UJT'            // Umumiy jismoniy tayyorgarlik
  | 'MJT'            // Maxsus jismoniy tayyorgarlik
  | 'Texnika'
  | 'Xoreografiya'
  | 'Kombinatsiya'
  | 'Tiklanish'
  | 'Musobaqa modeli'

/** Bitta seans bo'yicha hisoblangan natijalar */
export interface SessionResult {
  /** Ichki yuklama: sRPE = davomiylik × RPE (AU) */
  sRPE: number
  /** Tashqi yuklama: TL = davomiylik × intensivlik koeffitsiyenti */
  TL: number
  /** Kompleks yuklama indeksi (0–1) */
  bgmyki: number
  /** BGMYKI tarkibiy qismlari (normallashtirilgan, 0–1) */
  components: {
    ITL: number
    TL: number
    TJ: number
    JY: number
    TT: number
  }
  /** Har bir qismning indeksga qo'shgan hissasi */
  contributions: {
    ITL: number
    TL: number
    TJ: number
    JY: number
    TT: number
  }
  /** Yuklama zonasi */
  zone: Zone
  /** Puls bo'yicha aniqlangan zona (ikkilamchi tekshiruv) */
  hrZone: Zone
  /** Maksimal pulsga nisbatan foiz */
  hrPercent: number
  /** Indeks talqini */
  interpretation: Interpretation
  /** Qaror qabul qilish algoritmi natijasi */
  decision: Decision
}

export interface Zone {
  id: ZoneId
  name: string
  rpeRange: [number, number]
  hrRange: [number, number]
  purpose: string
  color: string
  bg: string
}

export interface Interpretation {
  label: string
  status: StatusLevel
  color: string
  bg: string
  description: string
}

/** Qaror algoritmi natijasi (infografika 8-bo'lim) */
export interface Decision {
  /** Qaysi qoida ishladi (1–5) */
  rule: number
  /** Shart matni */
  condition: string
  /** Harakat matni */
  action: string
  /** Yuklamani o'zgartirish koeffitsiyenti: 1.075 = +7,5% */
  factor: number
  /** Foizda o'zgarish matni */
  deltaLabel: string
  severity: 'success' | 'neutral' | 'warning' | 'danger' | 'critical'
  recommendations: string[]
}

/** Haftalik mikrotsikl kuni (infografika 6-bo'lim) */
export interface MicrocycleDay {
  short: string
  name: string
  intensity: string
  rpe: string
  content: string
  color: string
  /** Haftalik yuklamadagi ulush (0–1) */
  share: number
  rest?: boolean
}

/** Mezotsikl haftasi (infografika 7-bo'lim) */
export interface MesocycleWeek {
  week: number
  percentLabel: string
  percent: number
  au: number
  auLabel: string
  goal: string
  color: string
}

/** Mashg'ulot tarkibi ulushi (infografika — haftalik reja ekrani) */
export interface PlanBlock {
  name: SessionType | string
  percent: number
  color: string
  minutes: number
}

/** Guruh bo'yicha sportchi holati — murabbiy paneli uchun */
export interface AthleteStatus {
  athlete: Athlete
  weeklyAU: number
  avgIndex: number
  avgRPE: number
  avgRecovery: number
  status: StatusLevel
  statusLabel: string
  sessionsCount: number
  trend: number
}

export interface AppState {
  role: Role
  currentAthleteId: string
  athletes: Athlete[]
  sessions: Session[]
  seeded: boolean
}
