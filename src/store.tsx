import {
  createContext, useContext, useEffect, useMemo, useState, useCallback, type ReactNode,
} from 'react'
import type { AppState, Session, Athlete } from './lib/types'
import {
  loadState, saveState, resetState, upsertSession, removeSession, upsertAthlete,
} from './lib/storage'
import {
  type User, type Role, type RegisterInput,
  loadUsers, saveUsers, getSessionUserId, setSession,
  registerUser, verifyLogin, buildSeedUsers, changePassword,
} from './lib/auth'
import { buildSessionsForAthlete, makeAthlete } from './lib/seed'
import {
  type AppSettings, getSettings, saveSettings, resetSettings, onSettingsChange,
} from './lib/settings'
import { cloudStatus, pushUser, type CloudStatus } from './lib/cloud'

interface Store {
  /* Ma'lumot */
  state: AppState
  athlete: Athlete
  settings: AppSettings

  /* Foydalanuvchi */
  users: User[]
  user: User | null
  /** Demo rejim — hisobsiz ko'rish */
  demo: boolean
  loggedIn: boolean
  isAdmin: boolean
  isCoach: boolean

  /* Amallar */
  login: (username: string, password: string) => Promise<string | null>
  register: (input: RegisterInput & {
    age?: number; level?: Athlete['level']; withSample?: boolean
  }) => Promise<string | null>
  startDemo: () => void
  logout: () => void
  setPassword: (userId: string, newPassword: string) => Promise<void>
  deleteUser: (userId: string) => void
  setUserRole: (userId: string, role: Role) => void

  setAthlete: (id: string) => void
  addAthlete: (a: Athlete, withSample?: boolean) => void
  updateAthlete: (a: Athlete) => void
  deleteAthlete: (id: string) => void

  addSession: (s: Session) => void
  deleteSession: (id: string) => void

  updateSettings: (s: AppSettings) => void
  restoreSettings: () => void
  resetAll: () => void

  cloud: CloudStatus
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState())
  const [users, setUsers] = useState<User[]>(() => loadUsers())
  const [userId, setUserId] = useState<string | null>(() => getSessionUserId())
  const [demo, setDemo] = useState(false)
  const [settings, setSettingsState] = useState<AppSettings>(() => getSettings())
  const [cloud, setCloud] = useState<CloudStatus>(() => cloudStatus())

  useEffect(() => { saveState(state) }, [state])
  useEffect(() => { saveUsers(users) }, [users])
  useEffect(() => onSettingsChange(setSettingsState), [])

  // Birinchi ishga tushirishda boshlang'ich hisoblarni yaratish
  useEffect(() => {
    if (users.length === 0) {
      buildSeedUsers().then((seeded) => {
        setUsers((cur) => (cur.length === 0 ? seeded : cur))
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const user = useMemo(() => users.find((u) => u.id === userId) ?? null, [users, userId])

  const athlete = useMemo(() => {
    // Sportchi roli — o'z profili; boshqalar uchun tanlangan sportchi
    const wanted = user?.role === 'sportchi' && user.athleteId
      ? user.athleteId
      : state.currentAthleteId
    return state.athletes.find((a) => a.id === wanted) ?? state.athletes[0]
  }, [state.athletes, state.currentAthleteId, user])

  const login = useCallback(async (username: string, password: string) => {
    const r = await verifyLogin(username, password, loadUsers())
    if (!r.ok) return r.error
    setSession(r.user.id)
    setUserId(r.user.id)
    setDemo(false)
    if (r.user.role === 'sportchi' && r.user.athleteId)
      setState((s) => ({ ...s, currentAthleteId: r.user.athleteId! }))
    return null
  }, [])

  const register = useCallback(async (
    input: RegisterInput & { age?: number; level?: Athlete['level']; withSample?: boolean },
  ) => {
    const existing = loadUsers()
    let athleteId = input.athleteId

    // Sportchi ro'yxatdan o'tsa — unga yangi profil yaratiladi
    let newAthlete: Athlete | null = null
    if (input.role === 'sportchi' && !athleteId) {
      newAthlete = makeAthlete(input.fullName, input.age ?? 14, input.level ?? '2-daraja')
      athleteId = newAthlete.id
    }

    const r = await registerUser({ ...input, athleteId }, existing)
    if (!r.ok) return r.error

    const next = [...existing, r.user]
    setUsers(next)
    saveUsers(next)

    if (newAthlete) {
      const sample = input.withSample ? buildSessionsForAthlete(newAthlete) : []
      setState((s) => ({
        ...s,
        athletes: [...s.athletes, newAthlete!],
        sessions: [...s.sessions, ...sample].sort((a, b) => a.date.localeCompare(b.date)),
        currentAthleteId: newAthlete!.id,
      }))
    }

    setSession(r.user.id)
    setUserId(r.user.id)
    setDemo(false)

    // Bulut sozlangan bo'lsa — markaziy bazaga ham yoziladi (xatolik ilovani to'xtatmaydi)
    pushUser(r.user).then((ok) => { if (ok) setCloud(cloudStatus()) }).catch(() => {})
    return null
  }, [])

  const value = useMemo<Store>(() => ({
    state,
    athlete,
    settings,
    users,
    user,
    demo,
    loggedIn: !!user || demo,
    isAdmin: user?.role === 'admin',
    isCoach: user?.role === 'admin' || user?.role === 'murabbiy' || demo,

    login,
    register,
    startDemo: () => { setDemo(true); setUserId(null); setSession(null) },
    logout: () => { setSession(null); setUserId(null); setDemo(false) },

    setPassword: async (id, pw) => {
      const u = users.find((x) => x.id === id)
      if (!u) return
      const updated = await changePassword(u, pw)
      setUsers((cur) => cur.map((x) => (x.id === id ? updated : x)))
    },
    deleteUser: (id) => {
      setUsers((cur) => cur.filter((x) => x.id !== id))
      if (id === userId) { setSession(null); setUserId(null) }
    },
    setUserRole: (id, role) =>
      setUsers((cur) => cur.map((x) => (x.id === id ? { ...x, role } : x))),

    setAthlete: (id) => setState((s) => ({ ...s, currentAthleteId: id })),
    addAthlete: (a, withSample) => setState((s) => ({
      ...s,
      athletes: [...s.athletes, a],
      sessions: withSample
        ? [...s.sessions, ...buildSessionsForAthlete(a)].sort((x, y) => x.date.localeCompare(y.date))
        : s.sessions,
      currentAthleteId: a.id,
    })),
    updateAthlete: (a) => setState((s) => upsertAthlete(s, a)),
    deleteAthlete: (id) => setState((s) => {
      const athletes = s.athletes.filter((a) => a.id !== id)
      if (!athletes.length) return s // oxirgi sportchini o'chirishga yo'l qo'yilmaydi
      return {
        ...s,
        athletes,
        sessions: s.sessions.filter((x) => x.athleteId !== id),
        currentAthleteId: s.currentAthleteId === id ? athletes[0].id : s.currentAthleteId,
      }
    }),

    addSession: (sess) => setState((s) => upsertSession(s, sess)),
    deleteSession: (id) => setState((s) => removeSession(s, id)),

    updateSettings: (next) => saveSettings(next),
    restoreSettings: () => { resetSettings() },
    resetAll: () => {
      setState(resetState())
      resetSettings()
      buildSeedUsers().then((seeded) => { setUsers(seeded); saveUsers(seeded) })
      setSession(null); setUserId(null); setDemo(false)
    },

    cloud,
  }), [state, athlete, settings, users, user, demo, userId, cloud, login, register])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore StoreProvider ichida chaqirilishi kerak')
  return v
}
