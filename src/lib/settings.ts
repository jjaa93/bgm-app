/**
 * MODEL PARAMETRLARI
 * ==================
 * Model qotib qolgan emas: barcha koeffitsiyent va chegaralar shu yerda
 * saqlanadi va admin paneldan o'zgartiriladi. Hisoblash funksiyalari
 * (model.ts) shu qiymatlarni o'qiydi.
 */

export interface ZoneSetting {
  id: 'Z1' | 'Z2' | 'Z3' | 'Z4'
  name: string
  rpeMin: number
  rpeMax: number
  hrMin: number
  hrMax: number
  purpose: string
  color: string
  bg: string
}

export interface BandSetting {
  /** Yuqori chegara (shu qiymatgacha) */
  max: number
  label: string
  color: string
  bg: string
  description: string
}

export interface MicroDaySetting {
  short: string
  name: string
  intensity: string
  rpe: string
  content: string
  color: string
  share: number
  rest?: boolean
}

export interface MesoWeekSetting {
  week: number
  percentLabel: string
  percent: number
  goal: string
  color: string
}

export interface AppSettings {
  /** BGMYKI vazn koeffitsiyentlari (yig'indisi 1,00 bo'lishi kerak) */
  weights: { ITL: number; TL: number; TJ: number; JY: number; TT: number }
  /** Yuklama zonalari */
  zones: ZoneSetting[]
  /** Indeks talqini chegaralari */
  bands: BandSetting[]
  /** Daraja bo'yicha bazaviy haftalik yuklama (AU) */
  baseAU: Record<string, number>
  /** Daraja bo'yicha bitta seans uchun mos yozuvlar sRPE (AU) */
  sRPERef: Record<string, number>
  /** Maksimal pulsni hisoblash: HRmax = hrMaxConst − yosh */
  hrMaxConst: number
  /** Bitta mashg'ulotning standart davomiyligi (daqiqa) */
  sessionMinutes: number
  /** Mezotsikl haftalari */
  meso: MesoWeekSetting[]
  /** Haftalik mikrotsikl */
  micro: MicroDaySetting[]
  /** Mashg'ulot tarkibi (foizlar yig'indisi 100 bo'lishi kerak) */
  composition: { name: string; percent: number; color: string }[]
  /** Qaror algoritmi koeffitsiyentlari */
  decisionFactors: { r1: number; r2: number; r3: number; r4: number; r5: number }
  /** Guruh holati chegaralari (murabbiy paneli) */
  statusThresholds: {
    riskRecovery: number
    highRatio: number
    highIndex: number
    attentionRatio: number
    attentionRecovery: number
    attentionIndex: number
    lowRatio: number
  }
}

export const DEFAULT_SETTINGS: AppSettings = {
  weights: { ITL: 0.25, TL: 0.20, TJ: 0.20, JY: 0.15, TT: 0.20 },

  zones: [
    { id: 'Z1', name: 'Tiklovchi',         rpeMin: 1, rpeMax: 3,  hrMin: 50, hrMax: 60, purpose: 'Tiklanish, moslashuv',                  color: '#16a34a', bg: '#dcfce7' },
    { id: 'Z2', name: 'Rivojlantiruvchi',  rpeMin: 4, rpeMax: 5,  hrMin: 60, hrMax: 75, purpose: 'Umumiy va maxsus tayyorgarlik',         color: '#ca8a04', bg: '#fef9c3' },
    { id: 'Z3', name: 'Yuqori',            rpeMin: 6, rpeMax: 7,  hrMin: 75, hrMax: 90, purpose: 'Kombinatsiya, chidamlilik',             color: '#ea580c', bg: '#ffedd5' },
    { id: 'Z4', name: 'Maksimalga yaqin',  rpeMin: 8, rpeMax: 10, hrMin: 90, hrMax: 95, purpose: 'Musobaqa modeli, maksimal intensivlik', color: '#dc2626', bg: '#fee2e2' },
  ],

  bands: [
    { max: 0.30, label: 'Past',             color: '#0284c7', bg: '#e0f2fe', description: 'Yuklama tiklovchi darajada. Rivojlantiruvchi ta\'sir kutilmaydi.' },
    { max: 0.50, label: 'Me\'yoriy',        color: '#16a34a', bg: '#dcfce7', description: 'Yuklama me\'yoriy, umumiy tayyorgarlik uchun mos.' },
    { max: 0.75, label: 'Optimal',          color: '#16a34a', bg: '#dcfce7', description: 'Yuklama optimal zonada — moslashuv samarali kechadi.' },
    { max: 0.88, label: 'Yuqori',           color: '#ea580c', bg: '#ffedd5', description: 'Yuklama yuqori. Tiklanish ko\'rsatkichlari kuzatuvga olinsin.' },
    { max: 1.01, label: 'Haddan tashqari',  color: '#dc2626', bg: '#fee2e2', description: 'Yuklama ruxsat etilgan chegaradan yuqori — kamaytirish zarur.' },
  ],

  // 10–12 yoshli guruh: haftasiga 4 ta mashg'ulot × 95 daqiqa
  baseAU: { '3-daraja': 1900, '2-daraja': 2200, '1-daraja': 2450, 'NSU': 2650, 'SU': 2800 },
  sRPERef: { '3-daraja': 720, '2-daraja': 760, '1-daraja': 800, 'NSU': 850, 'SU': 900 },
  hrMaxConst: 220,
  sessionMinutes: 95,

  meso: [
    { week: 1, percentLabel: '90%',      percent: 0.90,  goal: 'Moslashuv',              color: '#60a5fa' },
    { week: 2, percentLabel: '100%',     percent: 1.00,  goal: 'Rivojlantirish',         color: '#34d399' },
    { week: 3, percentLabel: '105–110%', percent: 1.05,  goal: 'Yuklamani kuchaytirish', color: '#fbbf24' },
    { week: 4, percentLabel: '70–80%',   percent: 0.775, goal: 'Tiklanish + nazorat',    color: '#a78bfa' },
  ],

  // Mashg'ulot kunlari: dushanba, seshanba, payshanba, juma.
  // Ulushlar yig'indisi 1,00. Davomiylik qat'iy (95 daq), shuning uchun
  // kunlar o'rtasidagi farq RPE orqali beriladi.
  micro: [
    { short: 'Du', name: 'Dushanba',   intensity: 'O\'rtacha', rpe: 'RPE 4\u20135', content: 'UJT + texnika asoslari',      color: '#8b5cf6', share: 0.22 },
    { short: 'Se', name: 'Seshanba',   intensity: 'Yuqori',    rpe: 'RPE 6',         content: 'Maxsus JTT + element',        color: '#ec4899', share: 0.26 },
    { short: 'Ch', name: 'Chorshanba', intensity: 'Dam olish', rpe: '\u2014',           content: 'Dam olish',                   color: '#94a3b8', share: 0.00, rest: true },
    { short: 'Pa', name: 'Payshanba',  intensity: 'O\'rtacha', rpe: 'RPE 5',         content: 'Xoreografiya + egiluvchanlik', color: '#f59e0b', share: 0.22 },
    { short: 'Ju', name: 'Juma',       intensity: 'Yuqori',    rpe: 'RPE 6\u20137',     content: 'Kombinatsiya + nazorat',      color: '#3b82f6', share: 0.30 },
    { short: 'Sh', name: 'Shanba',     intensity: 'Dam olish', rpe: '\u2014',           content: 'Dam olish',                   color: '#94a3b8', share: 0.00, rest: true },
    { short: 'Ya', name: 'Yakshanba',  intensity: 'Dam olish', rpe: '\u2014',           content: 'Dam olish',                   color: '#94a3b8', share: 0.00, rest: true },
  ],

  composition: [
    { name: 'Umumiy jismoniy tayyorgarlik', percent: 10, color: '#22c55e' },
    { name: 'Maxsus jismoniy tayyorgarlik', percent: 20, color: '#eab308' },
    { name: 'Texnika',                      percent: 25, color: '#3b82f6' },
    { name: 'Xoreografiya',                 percent: 20, color: '#a855f7' },
    { name: 'Kombinatsiya',                 percent: 15, color: '#ec4899' },
    { name: 'Tiklanish / cho\'zilish',      percent: 10, color: '#14b8a6' },
  ],

  decisionFactors: { r1: 1.075, r2: 1.0, r3: 0.85, r4: 0.80, r5: 0.60 },

  // 4 kunlik rejimda bitta mashg'ulot haftalik hajmning ~25% ini tashkil
  // qiladi, shuning uchun chegaralar kengroq olingan
  statusThresholds: {
    riskRecovery: 3.0,
    highRatio: 1.25,
    highIndex: 0.80,
    attentionRatio: 1.08,
    attentionRecovery: 3.5,
    attentionIndex: 0.70,
    lowRatio: 0.85,
  },
}

/* ──────────────────────────────────────────────────────────── */

const KEY = 'bgm-yuklama-settings-v2'

/** Node muhitida (tekshiruv skriptlari) localStorage bo'lmaydi */
const store: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> =
  typeof localStorage !== 'undefined'
    ? localStorage
    : { getItem: () => null, setItem: () => {}, removeItem: () => {} }

let current: AppSettings = load()

function load(): AppSettings {
  try {
    const raw = store.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      // Yangi maydonlar qo'shilsa ham eski sozlama buzilmasin
      return deepMerge(structuredClone(DEFAULT_SETTINGS), parsed)
    }
  } catch {
    /* buzilgan sozlama — standart qiymatlar */
  }
  return structuredClone(DEFAULT_SETTINGS)
}

function deepMerge<T>(base: T, patch: any): T {
  if (patch === null || patch === undefined) return base
  if (Array.isArray(base)) return (Array.isArray(patch) ? patch : base) as T
  if (typeof base === 'object' && typeof patch === 'object') {
    const out: any = { ...base }
    for (const k of Object.keys(patch)) {
      out[k] = k in (base as any) ? deepMerge((base as any)[k], patch[k]) : patch[k]
    }
    return out
  }
  return (patch ?? base) as T
}

export function getSettings(): AppSettings {
  return current
}

export function saveSettings(next: AppSettings) {
  current = next
  try { store.setItem(KEY, JSON.stringify(next)) } catch { /* e'tiborsiz */ }
  listeners.forEach((f) => f(next))
}

export function resetSettings(): AppSettings {
  store.removeItem(KEY)
  current = structuredClone(DEFAULT_SETTINGS)
  listeners.forEach((f) => f(current))
  return current
}

/** Sozlama o'zgarganini kuzatish (React komponentlari uchun) */
const listeners = new Set<(s: AppSettings) => void>()
export function onSettingsChange(fn: (s: AppSettings) => void) {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}

/** Sozlamalarning to'g'riligini tekshirish */
export function validateSettings(s: AppSettings): string[] {
  const errs: string[] = []
  const w = Object.values(s.weights).reduce((a, b) => a + b, 0)
  if (Math.abs(w - 1) > 0.001)
    errs.push(`Vazn koeffitsiyentlari yig'indisi 1,00 bo'lishi kerak (hozir ${w.toFixed(3)}).`)

  const comp = s.composition.reduce((a, b) => a + b.percent, 0)
  if (Math.abs(comp - 100) > 0.5)
    errs.push(`Mashg'ulot tarkibi foizlari yig'indisi 100 bo'lishi kerak (hozir ${comp}).`)

  const share = s.micro.reduce((a, b) => a + b.share, 0)
  if (Math.abs(share - 1) > 0.005)
    errs.push(`Haftalik taqsimot ulushlari yig'indisi 1,00 bo'lishi kerak (hozir ${share.toFixed(3)}).`)

  for (let i = 1; i < s.zones.length; i++)
    if (s.zones[i].rpeMin <= s.zones[i - 1].rpeMax)
      errs.push(`${s.zones[i].id} zonasining RPE chegarasi ${s.zones[i - 1].id} bilan kesishyapti.`)

  for (let i = 1; i < s.bands.length; i++)
    if (s.bands[i].max <= s.bands[i - 1].max)
      errs.push('Indeks talqini chegaralari o\'sish tartibida bo\'lishi kerak.')

  return errs
}
