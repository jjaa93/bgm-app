/**
 * AUTENTIFIKATSIYA
 * ================
 * Foydalanuvchilar, rollar va sessiya. Parollar PBKDF2 (SHA-256, 150 000
 * iteratsiya) bilan tuz qo'shib xeshlanadi — ochiq matnda hech qayerda
 * saqlanmaydi.
 *
 * Ma'lumot qurilmada saqlanadi. Bulut sozlangan bo'lsa (cloud.ts), ro'yxatdan
 * o'tish markaziy bazaga ham yoziladi; internet bo'lmasa lokal rejim ishlaydi.
 */

export type Role = 'sportchi' | 'murabbiy' | 'admin'

export interface User {
  id: string
  username: string
  fullName: string
  role: Role
  /** Sportchi roli uchun — bog'langan sportchi yozuvi */
  athleteId?: string
  createdAt: string
  salt: string
  hash: string
  /** Bulutga yuborilganmi */
  synced?: boolean
}

const USERS_KEY = 'bgm-yuklama-users-v1'
const SESSION_KEY = 'bgm-yuklama-session-v1'

const store: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> =
  typeof localStorage !== 'undefined'
    ? localStorage
    : { getItem: () => null, setItem: () => {}, removeItem: () => {} }

/* ── Parol xeshlash ────────────────────────────────────── */

const enc = new TextEncoder()

function toHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export function randomSalt(): string {
  const a = new Uint8Array(16)
  crypto.getRandomValues(a)
  return [...a].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(salt), iterations: 150_000, hash: 'SHA-256' },
    key, 256,
  )
  return toHex(bits)
}

/** Vaqt bo'yicha barqaror taqqoslash */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}

/* ── Saqlash ───────────────────────────────────────────── */

export function loadUsers(): User[] {
  try {
    const raw = store.getItem(USERS_KEY)
    if (raw) return JSON.parse(raw) as User[]
  } catch { /* e'tiborsiz */ }
  return []
}

export function saveUsers(users: User[]) {
  try { store.setItem(USERS_KEY, JSON.stringify(users)) } catch { /* e'tiborsiz */ }
}

export function getSessionUserId(): string | null {
  return store.getItem(SESSION_KEY)
}

export function setSession(userId: string | null) {
  if (userId) store.setItem(SESSION_KEY, userId)
  else store.removeItem(SESSION_KEY)
}

/* ── Amallar ───────────────────────────────────────────── */

export const ROLE_LABELS: Record<Role, string> = {
  sportchi: 'Sportchi',
  murabbiy: 'Murabbiy',
  admin: 'Administrator',
}

export function normalizeUsername(u: string): string {
  return u.trim().toLowerCase()
}

export interface RegisterInput {
  username: string
  password: string
  fullName: string
  role: Role
  athleteId?: string
}

export type AuthResult =
  | { ok: true; user: User }
  | { ok: false; error: string }

export function validateRegistration(input: RegisterInput, users: User[]): string | null {
  const u = normalizeUsername(input.username)
  if (u.length < 3) return 'Foydalanuvchi nomi kamida 3 ta belgidan iborat bo\'lsin.'
  if (!/^[a-z0-9._-]+$/.test(u))
    return 'Foydalanuvchi nomida faqat lotin harflari, raqamlar va . _ - belgilari bo\'lsin.'
  if (users.some((x) => x.username === u)) return 'Bu foydalanuvchi nomi band.'
  if (input.password.length < 4) return 'Parol kamida 4 ta belgidan iborat bo\'lsin.'
  if (input.fullName.trim().length < 3) return 'F.I.Sh. to\'liq kiritilsin.'
  return null
}

export async function registerUser(input: RegisterInput, users: User[]): Promise<AuthResult> {
  const err = validateRegistration(input, users)
  if (err) return { ok: false, error: err }

  const salt = randomSalt()
  const hash = await hashPassword(input.password, salt)
  const user: User = {
    id: 'u_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4),
    username: normalizeUsername(input.username),
    fullName: input.fullName.trim(),
    role: input.role,
    athleteId: input.athleteId,
    createdAt: new Date().toISOString(),
    salt,
    hash,
  }
  return { ok: true, user }
}

export async function verifyLogin(
  username: string, password: string, users: User[],
): Promise<AuthResult> {
  const u = users.find((x) => x.username === normalizeUsername(username))
  if (!u) return { ok: false, error: 'Bunday foydalanuvchi topilmadi.' }
  const hash = await hashPassword(password, u.salt)
  if (!safeEqual(hash, u.hash)) return { ok: false, error: 'Parol noto\'g\'ri.' }
  return { ok: true, user: u }
}

export async function changePassword(user: User, newPassword: string): Promise<User> {
  const salt = randomSalt()
  const hash = await hashPassword(newPassword, salt)
  return { ...user, salt, hash }
}

/* ── Boshlang'ich hisoblar ─────────────────────────────── */

/** Tizim birinchi ochilganda yaratiladigan hisoblar */
export const SEED_ACCOUNTS: { username: string; password: string; fullName: string; role: Role }[] = [
  { username: 'admin',    password: 'admin2026',    fullName: 'Tizim administratori', role: 'admin' },
  { username: 'murabbiy', password: 'murabbiy2026', fullName: 'Bosh murabbiy',        role: 'murabbiy' },
]

export async function buildSeedUsers(): Promise<User[]> {
  const out: User[] = []
  for (const a of SEED_ACCOUNTS) {
    const r = await registerUser(
      { username: a.username, password: a.password, fullName: a.fullName, role: a.role },
      out,
    )
    if (r.ok) out.push(r.user)
  }
  return out
}
