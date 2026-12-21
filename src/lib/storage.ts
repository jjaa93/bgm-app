/**
 * Ma'lumotlarni saqlash qatlami.
 * Barcha ma'lumot qurilmaning o'zida (localStorage) saqlanadi —
 * ilova internetsiz ham to'liq ishlaydi.
 */

import type { AppState, Session, Athlete } from './types'
import { buildSeed } from './seed'

const KEY = 'bgm-yuklama-v2'

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppState
      if (parsed?.athletes?.length) return parsed
    }
  } catch {
    /* buzilgan ma'lumot — qaytadan yaratiladi */
  }
  return freshState()
}

export function freshState(): AppState {
  const { athletes, sessions } = buildSeed()
  return {
    role: 'sportchi',
    currentAthleteId: athletes[0].id,
    athletes,
    sessions,
    seeded: true,
  }
}

export function saveState(state: AppState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* saqlash imkoni bo'lmasa — jim o'tkazib yuboriladi */
  }
}

export function resetState(): AppState {
  localStorage.removeItem(KEY)
  const s = freshState()
  saveState(s)
  return s
}

export function upsertSession(state: AppState, session: Session): AppState {
  const idx = state.sessions.findIndex((s) => s.id === session.id)
  const sessions = idx >= 0
    ? state.sessions.map((s) => (s.id === session.id ? session : s))
    : [...state.sessions, session]
  sessions.sort((a, b) => a.date.localeCompare(b.date))
  return { ...state, sessions }
}

export function removeSession(state: AppState, id: string): AppState {
  return { ...state, sessions: state.sessions.filter((s) => s.id !== id) }
}

export function upsertAthlete(state: AppState, athlete: Athlete): AppState {
  const idx = state.athletes.findIndex((a) => a.id === athlete.id)
  const athletes = idx >= 0
    ? state.athletes.map((a) => (a.id === athlete.id ? athlete : a))
    : [...state.athletes, athlete]
  return { ...state, athletes }
}
