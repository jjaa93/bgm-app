import { useMemo, useState, useEffect } from 'react'
import {
  Users as UsersIcon, UserCog, SlidersHorizontal, BarChart3, Trash2, Plus,
  Save, RotateCcw, AlertCircle, CheckCircle2, Cloud, CloudOff, Pencil, X,
  FileSpreadsheet, ShieldCheck, Database,
} from 'lucide-react'
import { useStore } from '../store'
import { TopBar, Card, SectionTitle, Segmented, Avatar, Badge, Empty } from '../components/ui'
import { DEFAULT_SETTINGS, validateSettings, type AppSettings } from '../lib/settings'
import { makeAthlete } from '../lib/seed'
import { ROLE_LABELS, type Role } from '../lib/auth'
import { fetchUsers, ping, type CloudUserRow } from '../lib/cloud'
import {
  calcSRPE, calcBGMYKI, sessionsInRange, addDays, todayISO, sum, avg, fmtDate,
} from '../lib/model'
import type { Athlete } from '../lib/types'

type Tab = 'users' | 'athletes' | 'model' | 'stats'

export default function Admin() {
  const [tab, setTab] = useState<Tab>('users')

  return (
    <div className="flex-1 flex flex-col bg-slate-50">
      <TopBar title="Admin panel" subtitle="Tizimni boshqarish" back />

      <div className="px-4 pt-3 overflow-x-auto no-scrollbar">
        <div className="min-w-[400px]">
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: 'users', label: 'Foydalanuvchilar' },
              { value: 'athletes', label: 'Sportchilar' },
              { value: 'model', label: 'Model' },
              { value: 'stats', label: 'Statistika' },
            ]}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 pb-8">
        {tab === 'users' && <UsersTab />}
        {tab === 'athletes' && <AthletesTab />}
        {tab === 'model' && <ModelTab />}
        {tab === 'stats' && <StatsTab />}
      </div>
    </div>
  )
}

/* ══════════════ 1. FOYDALANUVCHILAR ══════════════ */

function UsersTab() {
  const { users, user, deleteUser, setUserRole, setPassword, cloud } = useStore()
  const [cloudRows, setCloudRows] = useState<CloudUserRow[] | null>(null)
  const [checking, setChecking] = useState(false)
  const [pwFor, setPwFor] = useState<string | null>(null)
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState('')

  async function checkCloud() {
    setChecking(true)
    const alive = await ping()
    setCloudRows(alive ? await fetchUsers() : null)
    setChecking(false)
  }

  useEffect(() => { if (cloud.configured) checkCloud() }, [cloud.configured])

  return (
    <div className="space-y-3">
      {/* Bulut holati */}
      <Card className={cloud.configured ? '' : '!bg-slate-100 !shadow-none'}>
        <div className="flex items-start gap-2.5">
          {cloud.configured
            ? <Cloud size={18} className="text-brand-600 mt-0.5 shrink-0" />
            : <CloudOff size={18} className="text-slate-400 mt-0.5 shrink-0" />}
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-slate-800">
              {cloud.configured ? 'Markaziy baza ulangan' : 'Lokal rejim'}
            </p>
            <p className="text-[11.5px] text-slate-500 leading-relaxed mt-0.5">
              {cloud.configured
                ? cloudRows
                  ? `Bazada ${cloudRows.length} ta foydalanuvchi qayd etilgan.`
                  : 'Bazaga ulanib bo\'lmadi — ilova lokal ma\'lumot bilan ishlayapti.'
                : 'Ma\'lumotlar shu qurilmada saqlanadi. Markaziy bazani yoqish uchun config.js fayliga Supabase kalitlarini qo\'ying.'}
            </p>
            {cloud.configured && (
              <button
                onClick={checkCloud} disabled={checking}
                className="btn-sm bg-slate-100 text-slate-700 mt-2"
              >
                {checking ? 'Tekshirilmoqda…' : 'Qayta tekshirish'}
              </button>
            )}
          </div>
        </div>
      </Card>

      <SectionTitle
        action={<span className="text-[11px] text-slate-400">{users.length} ta</span>}
      >
        Shu qurilmadagi foydalanuvchilar
      </SectionTitle>

      {!users.length && <Empty text="Foydalanuvchilar yo'q." />}

      <div className="space-y-2">
        {users.map((u) => (
          <Card key={u.id} className="!p-3">
            <div className="flex items-center gap-2.5">
              <div
                className="w-9 h-9 rounded-full grid place-items-center text-white text-[12px] font-bold shrink-0"
                style={{
                  background: u.role === 'admin' ? '#7c3aed'
                    : u.role === 'murabbiy' ? '#0891b2' : '#db2777',
                }}
              >
                {u.fullName.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-semibold text-slate-900 truncate">
                  {u.fullName}
                  {u.id === user?.id && (
                    <span className="ml-1.5 text-[10px] font-bold text-brand-700">(siz)</span>
                  )}
                </p>
                <p className="text-[11px] text-slate-500">
                  @{u.username} · {new Date(u.createdAt).toLocaleDateString('uz-UZ')}
                </p>
              </div>
              <select
                value={u.role}
                onChange={(e) => setUserRole(u.id, e.target.value as Role)}
                className="text-[11.5px] font-semibold rounded-lg border border-slate-200 px-2 py-1.5 bg-white shrink-0"
              >
                {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
                  <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                ))}
              </select>
            </div>

            <div className="flex gap-2 mt-2.5 pt-2.5 border-t border-slate-100">
              <button
                onClick={() => { setPwFor(pwFor === u.id ? null : u.id); setPw('') }}
                className="btn-sm bg-slate-100 text-slate-700 flex-1"
              >
                <ShieldCheck size={14} /> Parolni almashtirish
              </button>
              <button
                onClick={() => {
                  if (u.id === user?.id) { setMsg('O\'z hisobingizni o\'chira olmaysiz.'); return }
                  deleteUser(u.id)
                }}
                className="btn-sm bg-rose-50 text-rose-700 px-3"
                aria-label="O'chirish"
              >
                <Trash2 size={14} />
              </button>
            </div>

            {pwFor === u.id && (
              <div className="flex gap-2 mt-2">
                <input
                  className="input !py-2 !text-sm" type="text" placeholder="Yangi parol"
                  value={pw} onChange={(e) => setPw(e.target.value)}
                />
                <button
                  className="btn-sm bg-brand-700 text-white px-4"
                  onClick={async () => {
                    if (pw.length < 4) { setMsg('Parol kamida 4 ta belgi.'); return }
                    await setPassword(u.id, pw)
                    setPwFor(null); setPw(''); setMsg('Parol almashtirildi.')
                    setTimeout(() => setMsg(''), 2500)
                  }}
                >
                  Saqlash
                </button>
              </div>
            )}
          </Card>
        ))}
      </div>

      {msg && (
        <p className="text-[12px] text-center text-brand-700 bg-brand-50 rounded-lg py-2">{msg}</p>
      )}

      {cloudRows && cloudRows.length > 0 && (
        <>
          <SectionTitle>Markaziy bazadagi ro'yxat</SectionTitle>
          <Card className="!p-0 overflow-hidden">
            {cloudRows.slice(0, 50).map((r) => (
              <div key={r.id} className="px-3.5 py-2.5 border-b border-slate-100 last:border-0">
                <p className="text-[13px] font-semibold text-slate-800">{r.full_name}</p>
                <p className="text-[11px] text-slate-500">
                  @{r.username} · {ROLE_LABELS[r.role as Role] ?? r.role} ·{' '}
                  {new Date(r.created_at).toLocaleString('uz-UZ')}
                </p>
              </div>
            ))}
          </Card>
        </>
      )}
    </div>
  )
}

/* ══════════════ 2. SPORTCHILAR ══════════════ */

const LEVELS: Athlete['level'][] = ['3-daraja', '2-daraja', '1-daraja', 'NSU', 'SU']

function AthletesTab() {
  const { state, addAthlete, updateAthlete, deleteAthlete } = useStore()
  const [editing, setEditing] = useState<Athlete | null>(null)
  const [adding, setAdding] = useState(false)
  const [confirmDel, setConfirmDel] = useState<string | null>(null)

  const [form, setForm] = useState({ fullName: '', age: 11, level: '2-daraja' as Athlete['level'], withSample: true })

  function startAdd() {
    setForm({ fullName: '', age: 11, level: '2-daraja', withSample: true })
    setAdding(true); setEditing(null)
  }

  return (
    <div className="space-y-3">
      {!adding && !editing && (
        <button className="btn-primary w-full !py-3" onClick={startAdd}>
          <Plus size={17} /> Yangi sportchi qo'shish
        </button>
      )}

      {adding && (
        <Card className="ring-2 ring-brand-500">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-slate-900 text-[14px]">Yangi sportchi</h3>
            <button onClick={() => setAdding(false)} className="p-1 text-slate-400">
              <X size={18} />
            </button>
          </div>
          <AthleteForm form={form} setForm={setForm} showSample />
          <button
            className="btn-primary w-full mt-3 !py-2.5"
            disabled={form.fullName.trim().length < 3}
            onClick={() => {
              addAthlete(makeAthlete(form.fullName, form.age, form.level), form.withSample)
              setAdding(false)
            }}
          >
            <Save size={16} /> Saqlash
          </button>
        </Card>
      )}

      <SectionTitle
        action={<span className="text-[11px] text-slate-400">{state.athletes.length} ta</span>}
      >
        Sportchilar
      </SectionTitle>

      <div className="space-y-2">
        {state.athletes.map((a) => {
          const count = state.sessions.filter((s) => s.athleteId === a.id).length
          const isEditing = editing?.id === a.id
          return (
            <Card key={a.id} className={`!p-3 ${isEditing ? 'ring-2 ring-brand-500' : ''}`}>
              <div className="flex items-center gap-2.5">
                <Avatar initials={a.initials} color={a.avatarColor} size={38} />
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-semibold text-slate-900 truncate">{a.fullName}</p>
                  <p className="text-[11px] text-slate-500">
                    {a.age} yosh · {a.level} · {count} ta mashg'ulot
                  </p>
                </div>
                <button
                  onClick={() => setEditing(isEditing ? null : a)}
                  className="btn-sm bg-slate-100 text-slate-700 px-2.5"
                  aria-label="Tahrirlash"
                >
                  <Pencil size={14} />
                </button>
                <button
                  onClick={() => setConfirmDel(confirmDel === a.id ? null : a.id)}
                  className="btn-sm bg-rose-50 text-rose-700 px-2.5"
                  aria-label="O'chirish"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              {confirmDel === a.id && (
                <div className="mt-2.5 pt-2.5 border-t border-slate-100">
                  <p className="text-[12px] text-rose-800 leading-snug">
                    <strong>{a.fullName}</strong> va uning {count} ta mashg'ulot yozuvi
                    butunlay o'chiriladi. Bu amalni qaytarib bo'lmaydi.
                  </p>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <button className="btn-sm bg-slate-100 text-slate-700 py-2"
                      onClick={() => setConfirmDel(null)}>Bekor qilish</button>
                    <button className="btn-sm bg-rose-600 text-white py-2"
                      onClick={() => { deleteAthlete(a.id); setConfirmDel(null) }}>O'chirish</button>
                  </div>
                </div>
              )}

              {isEditing && (
                <div className="mt-3 pt-3 border-t border-slate-100 space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <Num label="Yoshi" value={editing.age}
                      onChange={(v) => setEditing({ ...editing, age: v, birthYear: new Date().getFullYear() - v })}
                      min={7} max={30} />
                    <div>
                      <label className="text-[11px] text-slate-500 block mb-1">Darajasi</label>
                      <select
                        className="input !py-2 !text-sm" value={editing.level}
                        onChange={(e) => setEditing({ ...editing, level: e.target.value as Athlete['level'] })}
                      >
                        {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Num label="Haftalik baza (AU)" value={editing.weeklyBaseAU}
                      onChange={(v) => setEditing({ ...editing, weeklyBaseAU: v })} min={500} max={9000} step={100} />
                    <Num label="Mos yozuvlar sRPE" value={editing.sRPERef}
                      onChange={(v) => setEditing({ ...editing, sRPERef: v })} min={200} max={3000} step={50} />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1">Guruh</label>
                    <input className="input !py-2 !text-sm" value={editing.group}
                      onChange={(e) => setEditing({ ...editing, group: e.target.value })} />
                  </div>
                  <button
                    className="btn-primary w-full !py-2.5"
                    onClick={() => { updateAthlete(editing); setEditing(null) }}
                  >
                    <Save size={16} /> Saqlash
                  </button>
                </div>
              )}
            </Card>
          )
        })}
      </div>
    </div>
  )
}

function AthleteForm({ form, setForm, showSample }: {
  form: { fullName: string; age: number; level: Athlete['level']; withSample: boolean }
  setForm: (f: any) => void
  showSample?: boolean
}) {
  return (
    <div className="space-y-3">
      <div>
        <label className="text-[11px] text-slate-500 block mb-1">F.I.Sh.</label>
        <input className="input !py-2.5" placeholder="Masalan: Karimova Lola"
          value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Num label="Yoshi" value={form.age} onChange={(v) => setForm({ ...form, age: v })} min={7} max={20} />
        <div>
          <label className="text-[11px] text-slate-500 block mb-1">Darajasi</label>
          <select className="input !py-2 !text-sm" value={form.level}
            onChange={(e) => setForm({ ...form, level: e.target.value })}>
            {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>
      </div>
      {showSample && (
        <label className="flex items-center gap-2 text-[12.5px] text-slate-700">
          <input type="checkbox" className="w-4 h-4 accent-brand-700"
            checked={form.withSample} onChange={(e) => setForm({ ...form, withSample: e.target.checked })} />
          Namunaviy 2 haftalik ma'lumot bilan yaratilsin
        </label>
      )}
    </div>
  )
}

/* ══════════════ 3. MODEL PARAMETRLARI ══════════════ */

function ModelTab() {
  const { settings, updateSettings, restoreSettings } = useStore()
  const [draft, setDraft] = useState<AppSettings>(() => structuredClone(settings))
  const [saved, setSaved] = useState(false)

  useEffect(() => { setDraft(structuredClone(settings)) }, [settings])

  const errors = useMemo(() => validateSettings(draft), [draft])
  const wSum = Object.values(draft.weights).reduce((a, b) => a + b, 0)
  const compSum = draft.composition.reduce((a, b) => a + b.percent, 0)
  const shareSum = draft.micro.reduce((a, b) => a + b.share, 0)

  function set(path: (d: AppSettings) => void) {
    const next = structuredClone(draft)
    path(next)
    setDraft(next)
    setSaved(false)
  }

  return (
    <div className="space-y-3">
      <Card className="!bg-brand-50 !shadow-none border border-brand-100">
        <p className="text-[12px] text-brand-900 leading-relaxed">
          Model qotib qolgan emas — quyidagi koeffitsiyent va chegaralarni
          o'zgartirsangiz, barcha hisob-kitoblar darhol yangi qiymatlar bo'yicha
          qayta bajariladi.
        </p>
      </Card>

      {/* Vazn koeffitsiyentlari */}
      <Card>
        <h3 className="text-[13.5px] font-bold text-slate-900 mb-1">
          BGMYKI vazn koeffitsiyentlari
        </h3>
        <p className="text-[11px] text-slate-500 mb-3">
          Yig'indisi 1,00 bo'lishi shart. Hozir:{' '}
          <strong className={Math.abs(wSum - 1) > 0.001 ? 'text-rose-600' : 'text-emerald-600'}>
            {wSum.toFixed(3)}
          </strong>
        </p>
        <div className="space-y-2.5">
          {([
            ['ITL', 'ichki trening yuklamasi'],
            ['TL', 'tashqi yuklama'],
            ['TJ', 'tiklanish darajasi'],
            ['JY', 'jismoniy yuklama'],
            ['TT', 'texnik yuklama'],
          ] as const).map(([k, name]) => (
            <div key={k} className="flex items-center gap-3">
              <span className="w-9 text-[12px] font-bold text-brand-700 shrink-0">{k}</span>
              <span className="text-[11.5px] text-slate-600 flex-1 min-w-0 truncate">{name}</span>
              <input
                type="number" step={0.05} min={0} max={1}
                className="input !py-1.5 !px-1.5 !w-[74px] !text-sm text-center tnum shrink-0"
                value={draft.weights[k]}
                onChange={(e) => set((d) => { d.weights[k] = +e.target.value })}
              />
            </div>
          ))}
        </div>
      </Card>

      {/* Zonalar */}
      <Card>
        <h3 className="text-[13.5px] font-bold text-slate-900 mb-3">Yuklama zonalari</h3>
        <div className="space-y-3">
          {draft.zones.map((z, i) => (
            <div key={z.id} className="pb-3 border-b border-slate-100 last:border-0 last:pb-0">
              <div className="flex items-center gap-2 mb-2">
                <span className="w-1.5 h-5 rounded-full" style={{ background: z.color }} />
                <span className="text-[12.5px] font-bold" style={{ color: z.color }}>
                  {z.id} — {z.name}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                <Num label="RPE dan" value={z.rpeMin} min={0} max={10}
                  onChange={(v) => set((d) => { d.zones[i].rpeMin = v })} />
                <Num label="RPE gacha" value={z.rpeMax} min={0} max={10}
                  onChange={(v) => set((d) => { d.zones[i].rpeMax = v })} />
                <Num label="% dan" value={z.hrMin} min={0} max={100}
                  onChange={(v) => set((d) => { d.zones[i].hrMin = v })} />
                <Num label="% gacha" value={z.hrMax} min={0} max={100}
                  onChange={(v) => set((d) => { d.zones[i].hrMax = v })} />
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Indeks talqini */}
      <Card>
        <h3 className="text-[13.5px] font-bold text-slate-900 mb-1">Indeks talqini chegaralari</h3>
        <p className="text-[11px] text-slate-500 mb-3">Har bir darajaning yuqori chegarasi</p>
        <div className="space-y-2">
          {draft.bands.map((b, i) => (
            <div key={b.label} className="flex items-center gap-3">
              <span className="w-1.5 h-5 rounded-full shrink-0" style={{ background: b.color }} />
              <span className="text-[12px] flex-1 min-w-0 truncate" style={{ color: b.color }}>
                {b.label}
              </span>
              <input
                type="number" step={0.01} min={0} max={1.01}
                className="input !py-1.5 !px-1.5 !w-[74px] !text-sm text-center tnum shrink-0"
                value={b.max}
                onChange={(e) => set((d) => { d.bands[i].max = +e.target.value })}
              />
            </div>
          ))}
        </div>
      </Card>

      {/* Bazaviy yuklama */}
      <Card>
        <h3 className="text-[13.5px] font-bold text-slate-900 mb-1">
          Daraja bo'yicha bazaviy haftalik yuklama (AU)
        </h3>
        <p className="text-[11px] text-slate-500 mb-3">
          Yangi sportchi qo'shilganda shu qiymat qo'llanadi
        </p>
        <div className="grid grid-cols-2 gap-2">
          {Object.keys(draft.baseAU).map((lvl) => (
            <Num key={lvl} label={lvl} value={draft.baseAU[lvl]} min={500} max={9000} step={100}
              onChange={(v) => set((d) => { d.baseAU[lvl] = v })} />
          ))}
          <Num label="HRmax doimiysi" value={draft.hrMaxConst} min={180} max={230}
            onChange={(v) => set((d) => { d.hrMaxConst = v })} />
          <Num label="Mashg'ulot davomiyligi (daq)" value={draft.sessionMinutes} min={20} max={240} step={5}
            onChange={(v) => set((d) => { d.sessionMinutes = v })} />
        </div>
      </Card>

      {/* Mezotsikl */}
      <Card>
        <h3 className="text-[13.5px] font-bold text-slate-900 mb-3">Mezotsikl haftalari (%)</h3>
        <div className="space-y-2.5">
          {draft.meso.map((w, i) => (
            <div key={w.week} className="rounded-xl border border-slate-100 p-2.5">
              <div className="flex items-center gap-2 mb-2">
                <span
                  className="w-6 h-6 rounded-lg grid place-items-center text-[11px] font-bold text-white shrink-0"
                  style={{ background: w.color }}
                >{w.week}</span>
                <input
                  className="input !py-1.5 !px-2.5 !text-[12.5px] flex-1 min-w-0" value={w.goal}
                  onChange={(e) => set((d) => { d.meso[i].goal = e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10.5px] text-slate-500 block mb-1">Yorliq</label>
                  <input
                    className="input !py-1.5 !px-2 !text-[12.5px] text-center" value={w.percentLabel}
                    onChange={(e) => set((d) => { d.meso[i].percentLabel = e.target.value })}
                  />
                </div>
                <Num label="Koeffitsiyent" value={w.percent} step={0.05} min={0.1} max={2}
                  onChange={(v) => set((d) => { d.meso[i].percent = v })} />
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Haftalik taqsimot */}
      <Card>
        <h3 className="text-[13.5px] font-bold text-slate-900 mb-1">Haftalik taqsimot (kun ulushi)</h3>
        <p className="text-[11px] text-slate-500 mb-3">
          Yig'indisi 1,00 bo'lsin. Hozir:{' '}
          <strong className={Math.abs(shareSum - 1) > 0.005 ? 'text-rose-600' : 'text-emerald-600'}>
            {shareSum.toFixed(3)}
          </strong>
        </p>
        <div className="space-y-2">
          {draft.micro.map((d0, i) => (
            <div key={d0.short} className="flex items-center gap-2.5">
              <span className="w-1.5 h-5 rounded-full shrink-0" style={{ background: d0.color }} />
              <span className="text-[11.5px] text-slate-700 w-[52px] shrink-0">{d0.short}</span>
              <input
                className="input !py-1.5 !px-2 !text-[12px] flex-1 min-w-0" value={d0.content}
                onChange={(e) => set((d) => { d.micro[i].content = e.target.value })}
              />
              <input
                type="number" step={0.01} min={0} max={1}
                className="input !py-1.5 !px-1 !w-[64px] !text-[13px] text-center tnum shrink-0" value={d0.share}
                onChange={(e) => set((d) => { d.micro[i].share = +e.target.value })}
              />
            </div>
          ))}
        </div>
      </Card>

      {/* Mashg'ulot tarkibi */}
      <Card>
        <h3 className="text-[13.5px] font-bold text-slate-900 mb-1">Mashg'ulot tarkibi (%)</h3>
        <p className="text-[11px] text-slate-500 mb-3">
          Yig'indisi 100 bo'lsin. Hozir:{' '}
          <strong className={Math.abs(compSum - 100) > 0.5 ? 'text-rose-600' : 'text-emerald-600'}>
            {compSum}
          </strong>
        </p>
        <div className="space-y-2">
          {draft.composition.map((c, i) => (
            <div key={c.name} className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: c.color }} />
              <span className="text-[12px] text-slate-700 flex-1 min-w-0 truncate">{c.name}</span>
              <input
                type="number" step={1} min={0} max={100}
                className="input !py-1.5 !px-1.5 !w-[70px] !text-sm text-center tnum shrink-0" value={c.percent}
                onChange={(e) => set((d) => { d.composition[i].percent = +e.target.value })}
              />
            </div>
          ))}
        </div>
      </Card>

      {/* Qaror koeffitsiyentlari */}
      <Card>
        <h3 className="text-[13.5px] font-bold text-slate-900 mb-3">
          Qaror algoritmi koeffitsiyentlari
        </h3>
        <div className="space-y-2">
          {([
            ['r1', '1-qoida — yuklamani oshirish'],
            ['r2', '2-qoida — saqlash'],
            ['r3', '3-qoida — kamaytirish'],
            ['r4', '4-qoida — texnik xatolar'],
            ['r5', '5-qoida — og\'riq belgisi'],
          ] as const).map(([k, name]) => (
            <div key={k} className="flex items-center gap-3">
              <span className="text-[12px] text-slate-700 flex-1 min-w-0 truncate">{name}</span>
              <input
                type="number" step={0.025} min={0.1} max={2}
                className="input !py-1.5 !px-1.5 !w-[74px] !text-sm text-center tnum shrink-0"
                value={draft.decisionFactors[k]}
                onChange={(e) => set((d) => { d.decisionFactors[k] = +e.target.value })}
              />
            </div>
          ))}
        </div>
      </Card>

      {/* Xatolar va saqlash */}
      {errors.length > 0 && (
        <Card className="!bg-rose-50 !shadow-none border border-rose-200">
          <div className="flex items-start gap-2">
            <AlertCircle size={16} className="text-rose-600 mt-0.5 shrink-0" />
            <ul className="space-y-1">
              {errors.map((e, i) => (
                <li key={i} className="text-[12px] text-rose-800 leading-snug">{e}</li>
              ))}
            </ul>
          </div>
        </Card>
      )}

      {saved && (
        <div className="flex items-center justify-center gap-1.5 text-[12.5px] text-emerald-700
                        bg-emerald-50 rounded-xl py-2.5">
          <CheckCircle2 size={15} /> Saqlandi — hisob-kitoblar yangilandi
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5 pb-2">
        <button
          className="btn-ghost !py-3"
          onClick={() => { restoreSettings(); setDraft(structuredClone(DEFAULT_SETTINGS)); setSaved(false) }}
        >
          <RotateCcw size={16} /> Standart
        </button>
        <button
          className="btn-primary !py-3" disabled={errors.length > 0}
          onClick={() => { updateSettings(draft); setSaved(true) }}
        >
          <Save size={16} /> Saqlash
        </button>
      </div>
    </div>
  )
}

/* ══════════════ 4. STATISTIKA ══════════════ */

function StatsTab() {
  const { state, users } = useStore()
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const d = useMemo(() => {
    const today = todayISO()
    const from = addDays(today, -29)
    const recent = state.sessions.filter((s) => s.date >= from)
    const totalAU = sum(state.sessions.map((s) => calcSRPE(s.duration, s.rpe)))
    const byLevel: Record<string, number> = {}
    for (const a of state.athletes) byLevel[a.level] = (byLevel[a.level] ?? 0) + 1
    return {
      totalAU,
      recent,
      byLevel,
      avgIndex: avg(state.sessions.map((s) => {
        const a = state.athletes.find((x) => x.id === s.athleteId)
        return a ? calcBGMYKI(s, a).bgmyki : 0
      })),
      firstDate: state.sessions[0]?.date,
      lastDate: state.sessions[state.sessions.length - 1]?.date,
      painCount: state.sessions.filter((s) => s.painFlag).length,
    }
  }, [state])

  async function exportAll() {
    setBusy(true); setMsg('Fayl tayyorlanmoqda…')
    try {
      const XLSX = await import('xlsx')
      const wb = XLSX.utils.book_new()

      const sum1 = [
        ['Tizim hisoboti', new Date().toLocaleString('uz-UZ')],
        ['Foydalanuvchilar', users.length],
        ['Sportchilar', state.athletes.length],
        ['Mashgulotlar', state.sessions.length],
        ['Jami yuklama (AU)', d.totalAU],
        ['Ortacha BGMYKI', Math.round(d.avgIndex * 100) / 100],
        ['Ogriq qayd etilgan', d.painCount],
        ['Davr', `${d.firstDate ?? '-'} … ${d.lastDate ?? '-'}`],
      ]
      const ws1 = XLSX.utils.aoa_to_sheet(sum1)
      ws1['!cols'] = [{ wch: 24 }, { wch: 30 }]
      XLSX.utils.book_append_sheet(wb, ws1, 'Umumiy')

      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(
        users.map((u) => ({
          Foydalanuvchi: u.username, FISh: u.fullName,
          Rol: ROLE_LABELS[u.role], Yaratilgan: new Date(u.createdAt).toLocaleString('uz-UZ'),
        })),
      ), 'Foydalanuvchilar')

      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(
        state.athletes.map((a) => ({
          FISh: a.fullName, Yoshi: a.age, Darajasi: a.level, Guruh: a.group,
          'Haftalik baza (AU)': a.weeklyBaseAU,
          Mashgulotlar: state.sessions.filter((s) => s.athleteId === a.id).length,
          'Jami AU': sum(state.sessions.filter((s) => s.athleteId === a.id)
            .map((s) => calcSRPE(s.duration, s.rpe))),
        })),
      ), 'Sportchilar')

      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(
        state.sessions.map((s) => {
          const a = state.athletes.find((x) => x.id === s.athleteId)
          return {
            Sana: s.date, Sportchi: a?.fullName ?? s.athleteId, Turi: s.type,
            Davomiyligi: s.duration, RPE: s.rpe,
            sRPE: calcSRPE(s.duration, s.rpe),
            BGMYKI: a ? calcBGMYKI(s, a).bgmyki : '',
            Puls: s.avgHR, Tiklanish: s.recovery, Uyqu: s.sleep,
            Charchoq: s.fatigue, 'Texnik xatolar': s.technicalErrors,
            Ogriq: s.painFlag ? 'Ha' : 'Yoq',
          }
        }),
      ), 'Mashgulotlar')

      XLSX.writeFile(wb, `BGM_tizim_hisoboti_${todayISO()}.xlsx`)
      setMsg('Fayl tayyor.')
    } catch {
      setMsg('Eksportda xatolik.')
    } finally {
      setBusy(false)
      setTimeout(() => setMsg(''), 3500)
    }
  }

  function backup() {
    const data = {
      version: 1,
      exportedAt: new Date().toISOString(),
      athletes: state.athletes,
      sessions: state.sessions,
      users: users.map(({ salt, hash, ...u }) => u),
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `BGM_zaxira_${todayISO()}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    setMsg('Zaxira nusxa saqlandi.')
    setTimeout(() => setMsg(''), 3000)
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2.5">
        <Stat icon={<UsersIcon size={15} />} label="Foydalanuvchilar" value={users.length} />
        <Stat icon={<UserCog size={15} />} label="Sportchilar" value={state.athletes.length} />
        <Stat icon={<BarChart3 size={15} />} label="Mashg'ulotlar" value={state.sessions.length} />
        <Stat icon={<Database size={15} />} label="Jami yuklama"
          value={`${(d.totalAU / 1000).toFixed(1)}k`} unit="AU" />
      </div>

      <Card className="!p-0 overflow-hidden">
        <Row label="O'rtacha BGMYKI" value={d.avgIndex.toFixed(2)} />
        <Row label="So'nggi 30 kundagi mashg'ulotlar" value={String(d.recent.length)} />
        <Row label="Og'riq belgisi qayd etilgan" value={String(d.painCount)} />
        <Row label="Ma'lumot davri"
          value={d.firstDate ? `${fmtDate(d.firstDate)} — ${fmtDate(d.lastDate!)}` : '—'} last />
      </Card>

      <SectionTitle>Daraja bo'yicha taqsimot</SectionTitle>
      <Card className="!p-0 overflow-hidden">
        {Object.entries(d.byLevel).map(([lvl, n], i, arr) => (
          <Row key={lvl} label={lvl} value={`${n} ta`} last={i === arr.length - 1} />
        ))}
      </Card>

      {msg && (
        <p className="text-[12px] text-center text-brand-700 bg-brand-50 rounded-lg py-2">{msg}</p>
      )}

      <div className="space-y-2 pt-1">
        <button className="btn-primary w-full !py-3" onClick={exportAll} disabled={busy}>
          <FileSpreadsheet size={17} /> To'liq hisobotni Excel'ga chiqarish
        </button>
        <button className="btn-ghost w-full !py-3" onClick={backup}>
          <Database size={16} /> Zaxira nusxa (JSON)
        </button>
      </div>
    </div>
  )
}

/* ── Yordamchilar ─────────────────────────────── */

function Num({
  label, value, onChange, min, max, step = 1,
}: {
  label: string; value: number; onChange: (v: number) => void
  min?: number; max?: number; step?: number
}) {
  return (
    <div>
      <label className="text-[10.5px] text-slate-500 block mb-1 leading-tight">{label}</label>
      <input
        type="number" className="input !py-1.5 !px-1.5 !text-sm text-center tnum"
        value={value} min={min} max={max} step={step}
        onChange={(e) => onChange(+e.target.value)}
      />
    </div>
  )
}

function Stat({ icon, label, value, unit }: {
  icon: React.ReactNode; label: string; value: React.ReactNode; unit?: string
}) {
  return (
    <Card className="!p-3.5">
      <div className="flex items-center gap-1.5 text-slate-500 mb-1">
        {icon}<span className="text-[11px] font-medium">{label}</span>
      </div>
      <p className="text-xl font-bold tnum text-slate-900">
        {value}{unit && <span className="text-[11px] font-medium text-slate-500"> {unit}</span>}
      </p>
    </Card>
  )
}

function Row({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <div className={`flex items-center justify-between px-3.5 py-3 ${last ? '' : 'border-b border-slate-100'}`}>
      <span className="text-[12.5px] text-slate-700">{label}</span>
      <span className="text-[12.5px] font-bold tnum text-slate-900">{value}</span>
    </div>
  )
}
