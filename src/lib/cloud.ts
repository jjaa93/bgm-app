/**
 * BULUT QATLAMI (ixtiyoriy)
 * =========================
 * Ilova buluтsiz ham to'liq ishlaydi. Agar `public/config.js` faylida
 * Supabase kalitlari ko'rsatilgan bo'lsa, ro'yxatdan o'tish va mashg'ulot
 * ma'lumotlari markaziy bazaga ham yoziladi — shunda admin barcha
 * qurilmalardagi foydalanuvchilarni ko'radi.
 *
 * Muhim: bu yerdagi har bir so'rov vaqt chegarasi bilan o'ralgan va
 * xatolik ilovani hech qachon to'xtatmaydi. Internet bo'lmasa yoki baza
 * javob bermasa — ilova jim lokal rejimda davom etadi.
 *
 * Supabase'da kerakli jadvallar `supabase-schema.sql` faylida.
 */

import type { User } from './auth'
import type { Athlete, Session } from './types'

declare global {
  interface Window {
    __BGM_CONFIG__?: { supabaseUrl?: string; supabaseAnonKey?: string }
  }
}

export interface CloudStatus {
  /** Kalitlar ko'rsatilganmi */
  configured: boolean
  /** Oxirgi so'rov muvaffaqiyatli bo'ldimi */
  online: boolean
  lastSync: string | null
  lastError: string | null
}

let status: CloudStatus = {
  configured: false,
  online: false,
  lastSync: null,
  lastError: null,
}

function config() {
  const c = typeof window !== 'undefined' ? window.__BGM_CONFIG__ : undefined
  const url = (c?.supabaseUrl || '').trim().replace(/\/+$/, '')
  const key = (c?.supabaseAnonKey || '').trim()
  // Namuna qiymatlari sozlangan deb hisoblanmaydi
  const ok = !!url && !!key && !url.includes('SIZNING') && !key.includes('SIZNING')
  return { url, key, ok }
}

status.configured = config().ok

export function cloudStatus(): CloudStatus {
  return { ...status, configured: config().ok }
}

/** Vaqt chegarasi bilan so'rov — osib qolish bo'lmasin */
async function req(path: string, init: RequestInit = {}, timeoutMs = 4000): Promise<Response | null> {
  const { url, key, ok } = config()
  if (!ok) return null

  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(`${url}/rest/v1/${path}`, {
      ...init,
      signal: ctrl.signal,
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
        ...(init.headers || {}),
      },
    })
    if (!res.ok) {
      status = { ...status, online: false, lastError: `HTTP ${res.status}` }
      return null
    }
    status = { ...status, online: true, lastSync: new Date().toISOString(), lastError: null }
    return res
  } catch (e: any) {
    status = {
      ...status,
      online: false,
      lastError: e?.name === 'AbortError' ? 'Vaqt tugadi' : 'Tarmoqqa ulanib bo\'lmadi',
    }
    return null
  } finally {
    clearTimeout(t)
  }
}

/* ── Yozish ────────────────────────────────────────────── */

/** Foydalanuvchini markaziy bazaga yozish. Parol xeshi yuborilmaydi. */
export async function pushUser(u: User): Promise<boolean> {
  const res = await req('users', {
    method: 'POST',
    body: JSON.stringify([{
      id: u.id,
      username: u.username,
      full_name: u.fullName,
      role: u.role,
      athlete_id: u.athleteId ?? null,
      created_at: u.createdAt,
      device: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 120) : null,
    }]),
  })
  return !!res
}

export async function pushAthlete(a: Athlete): Promise<boolean> {
  const res = await req('athletes', {
    method: 'POST',
    body: JSON.stringify([{
      id: a.id, full_name: a.fullName, age: a.age, level: a.level,
      group_name: a.group, weekly_base_au: a.weeklyBaseAU, srpe_ref: a.sRPERef,
    }]),
  })
  return !!res
}

export async function pushSessions(list: Session[]): Promise<boolean> {
  if (!list.length) return true
  const res = await req('sessions', {
    method: 'POST',
    body: JSON.stringify(list.map((s) => ({
      id: s.id, athlete_id: s.athleteId, date: s.date, duration: s.duration,
      rpe: s.rpe, avg_hr: s.avgHR, intensity_coef: s.intensityCoef,
      recovery: s.recovery, physical_load: s.physicalLoad, technical_load: s.technicalLoad,
      sleep: s.sleep, fatigue: s.fatigue, technical_errors: s.technicalErrors,
      pain_flag: s.painFlag, type: s.type,
    }))),
  })
  return !!res
}

/* ── O'qish ────────────────────────────────────────────── */

export interface CloudUserRow {
  id: string
  username: string
  full_name: string
  role: string
  created_at: string
  device: string | null
}

/** Markaziy bazadagi barcha foydalanuvchilar (admin panel uchun) */
export async function fetchUsers(): Promise<CloudUserRow[] | null> {
  const res = await req('users?select=*&order=created_at.desc', {
    method: 'GET',
    headers: { Prefer: 'return=representation' },
  })
  if (!res) return null
  try { return (await res.json()) as CloudUserRow[] } catch { return null }
}

/** Ulanishni tekshirish */
export async function ping(): Promise<boolean> {
  const res = await req('users?select=id&limit=1', {
    method: 'GET',
    headers: { Prefer: 'return=representation' },
  }, 3500)
  return !!res
}
