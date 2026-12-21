import { useState } from 'react'
import { useStore } from '../store'
import HeroImage from '../components/HeroImage'
import { APP_NAME_HEAD, APP_NAME_TAIL, TAGLINE, CERTIFICATE } from '../lib/brand'
import {
  Shield, ChevronLeft, Eye, EyeOff, AlertCircle, Loader2, Info, Download,
} from 'lucide-react'
import type { Role } from '../lib/auth'
import type { Athlete } from '../lib/types'

const LEVELS: Athlete['level'][] = ['3-daraja', '2-daraja', '1-daraja', 'NSU', 'SU']

export default function Login() {
  const { login, register, startDemo } = useStore()
  const [mode, setMode] = useState<'start' | 'login' | 'register'>('start')

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState<Role>('sportchi')
  const [age, setAge] = useState(11)
  const [level, setLevel] = useState<Athlete['level']>('2-daraja')
  const [withSample, setWithSample] = useState(true)

  const [show, setShow] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit() {
    setBusy(true); setErr(null)
    const e = mode === 'login'
      ? await login(username, password)
      : await register({ username, password, fullName, role, age, level, withSample })
    setBusy(false)
    if (e) setErr(e)
  }

  /* ── Boshlang'ich ekran ──────────────────────────────── */
  if (mode === 'start') {
    return (
      <div
        className="login-screen flex flex-col overflow-y-auto text-white"
        style={{
          background: 'linear-gradient(180deg, #BE185D 0%, #9D174D 42%, #6B0F38 100%)',
          paddingTop: 'var(--safe-top)',
          paddingBottom: 'var(--safe-bottom)',
        }}
      >
        {/* Logotip, dastur nomi va shior */}
        <div className="px-5 pt-6 shrink-0">
          <div className="flex items-start gap-3">
            <img
              src="./icon.svg"
              alt=""
              className="w-14 h-14 rounded-2xl shrink-0 shadow-lg"
              draggable={false}
            />
            <div className="min-w-0 pt-0.5">
              <h1 className="text-[25px] font-extrabold leading-none tracking-tight">
                {APP_NAME_HEAD}
              </h1>
              <p className="text-[12.5px] text-brand-100 leading-snug mt-1.5">
                {APP_NAME_TAIL}
              </p>
            </div>
          </div>
          <p className="text-center text-[15px] font-bold italic mt-5">
            {TAGLINE}
          </p>
        </div>

        {/* Gimnastikachi — alohida qatlamda, matn bilan hech qachon kesishmaydi.
            object-contain tasvirni maydon ichiga sig'diradi, tashqariga chiqmaydi. */}
        <div className="flex-1 min-h-0 px-5 py-3 relative">
          {/* Yumshoq yorug'lik: to'q ko'k legging to'q fonda ajralib tursin */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse 56% 44% at 50% 50%, rgba(255,255,255,0.15), rgba(255,255,255,0) 72%)',
            }}
          />
          <div className="w-full h-full max-w-[340px] mx-auto relative">
            <HeroImage className="w-full h-full object-contain" />
          </div>
        </div>

        <div className="px-6 pb-7 pt-1 space-y-2.5 shrink-0">
          <button
            className="btn w-full py-3.5 bg-white text-brand-800 font-semibold shadow-lift hover:bg-brand-50"
            onClick={() => { setMode('login'); setErr(null) }}
          >
            Kirish
          </button>
          <button
            className="btn w-full py-3.5 border border-white/40 text-white hover:bg-white/10"
            onClick={() => { setMode('register'); setErr(null) }}
          >
            Ro'yxatdan o'tish
          </button>
          <button
            className="w-full text-center text-sm text-brand-100 underline underline-offset-4 pt-2 pb-1"
            onClick={startDemo}
          >
            Hisobsiz ko'rish — demo rejim
          </button>

          <a
            href="./yuklab-olish.html"
            className="flex items-center justify-center gap-1.5 text-[12px] text-brand-200 pt-1"
          >
            <Download size={13} /> Android ilovasini yuklab olish
          </a>

          <p className="text-center text-[10.5px] text-brand-300 pt-2 leading-relaxed">
            {CERTIFICATE.authority}<br />
            Guvohnoma № {CERTIFICATE.number} · {CERTIFICATE.registeredAt}
          </p>
        </div>
      </div>
    )
  }

  /* ── Kirish / ro'yxatdan o'tish ──────────────────────── */
  const isReg = mode === 'register'

  return (
    <div
      className="flex-1 flex flex-col bg-white overflow-y-auto"
      style={{ paddingTop: 'var(--safe-top)', paddingBottom: 'var(--safe-bottom)' }}
    >
      <div className="px-4 pt-4">
        <button
          onClick={() => { setMode('start'); setErr(null) }}
          className="p-2 -ml-2 rounded-lg text-slate-500 hover:bg-slate-100"
          aria-label="Orqaga"
        >
          <ChevronLeft size={22} />
        </button>
      </div>

      <div className="px-6 pt-3 flex-1 pb-4">
        <h1 className="text-2xl font-bold text-slate-900">
          {isReg ? 'Ro\'yxatdan o\'tish' : 'Tizimga kirish'}
        </h1>
        <p className="text-slate-500 text-sm mt-1.5 mb-6">
          {isReg
            ? 'Hisob shu qurilmada yaratiladi. Elektron pochta va tasdiqlash kerak emas.'
            : 'Foydalanuvchi nomi va parolingizni kiriting.'}
        </p>

        <div className="space-y-4">
          {isReg && (
            <>
              <Field label="F.I.Sh.">
                <input
                  className="input" placeholder="Masalan: Saidova Dilnoza"
                  value={fullName} onChange={(e) => setFullName(e.target.value)}
                  autoComplete="name"
                />
              </Field>

              <Field label="Rol">
                <div className="grid grid-cols-3 gap-2">
                  {(['sportchi', 'murabbiy', 'admin'] as Role[]).map((r) => (
                    <button
                      key={r}
                      onClick={() => setRole(r)}
                      className={`py-2.5 rounded-xl text-[12.5px] font-semibold border transition ${
                        role === r
                          ? 'bg-brand-700 text-white border-brand-700'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {r === 'sportchi' ? 'Sportchi' : r === 'murabbiy' ? 'Murabbiy' : 'Admin'}
                    </button>
                  ))}
                </div>
              </Field>

              {role === 'sportchi' && (
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Yoshi">
                    <input
                      type="number" className="input tnum" value={age} min={7} max={20}
                      onChange={(e) => setAge(Math.max(7, Math.min(20, +e.target.value || 0)))}
                    />
                  </Field>
                  <Field label="Sport darajasi">
                    <select
                      className="input" value={level}
                      onChange={(e) => setLevel(e.target.value as Athlete['level'])}
                    >
                      {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </Field>
                </div>
              )}
            </>
          )}

          <Field label="Foydalanuvchi nomi">
            <input
              className="input" placeholder="masalan: dilnoza" autoCapitalize="none"
              autoCorrect="off" autoComplete="username"
              value={username} onChange={(e) => setUsername(e.target.value)}
            />
          </Field>

          <Field label="Parol">
            <div className="relative">
              <input
                className="input pr-12" type={show ? 'text' : 'password'}
                placeholder="kamida 4 ta belgi"
                autoComplete={isReg ? 'new-password' : 'current-password'}
                value={password} onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !busy) submit() }}
              />
              <button
                type="button" onClick={() => setShow((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400"
                aria-label={show ? 'Parolni yashirish' : 'Parolni ko\'rsatish'}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </Field>

          {isReg && role === 'sportchi' && (
            <button
              onClick={() => setWithSample((v) => !v)}
              className={`w-full flex items-center justify-between gap-2 rounded-xl px-3.5 py-3 border text-left transition ${
                withSample ? 'bg-brand-50 border-brand-200' : 'bg-white border-slate-200'
              }`}
            >
              <span className="min-w-0">
                <span className="text-[13px] font-medium text-slate-800 block">
                  Namunaviy ma'lumot bilan boshlash
                </span>
                <span className="text-[11px] text-slate-500 block mt-0.5">
                  2 haftalik namunaviy mashg'ulot tarixi yaratiladi, shunda
                  diagrammalar darhol ko'rinadi
                </span>
              </span>
              <span
                className={`w-11 h-6 rounded-full shrink-0 relative transition ${
                  withSample ? 'bg-brand-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${
                    withSample ? 'left-[22px]' : 'left-0.5'
                  }`}
                />
              </span>
            </button>
          )}

          {err && (
            <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2.5">
              <AlertCircle size={16} className="text-rose-600 mt-0.5 shrink-0" />
              <p className="text-[12.5px] text-rose-800 leading-snug">{err}</p>
            </div>
          )}

          {!isReg && (
            <div className="flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2.5">
              <Info size={15} className="text-slate-400 mt-0.5 shrink-0" />
              <p className="text-[11.5px] text-slate-600 leading-relaxed">
                Sinab ko'rish uchun: <strong>admin</strong> / <strong>admin2026</strong> yoki{' '}
                <strong>murabbiy</strong> / <strong>murabbiy2026</strong>
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="px-6 pb-7 pt-2 bg-white sticky bottom-0 border-t border-slate-100">
        <button className="btn-primary w-full" onClick={submit} disabled={busy}>
          {busy && <Loader2 size={17} className="animate-spin" />}
          {isReg ? 'Ro\'yxatdan o\'tish' : 'Kirish'}
        </button>
        <button
          className="w-full text-center text-[13px] text-brand-700 pt-3 font-medium"
          onClick={() => { setMode(isReg ? 'login' : 'register'); setErr(null) }}
        >
          {isReg ? 'Hisobingiz bormi? Kirish' : 'Hisobingiz yo\'qmi? Ro\'yxatdan o\'tish'}
        </button>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="field-label mb-1.5">{label}</label>
      {children}
    </div>
  )
}
