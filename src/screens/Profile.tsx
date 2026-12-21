import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Users, FileBarChart, BookOpen, RotateCcw, LogOut, ChevronRight,
  UserCircle, Info, Download, ShieldCheck, Cloud, CloudOff, Award,
} from 'lucide-react'
import { ROLE_LABELS } from '../lib/auth'
import { APP_NAME, CERTIFICATE, APP_VERSION } from '../lib/brand'
import { useStore } from '../store'
import { TopBar, Card, SectionTitle, Avatar, Badge } from '../components/ui'
import { sessionsInRange, calcSRPE, todayISO, addDays, sum } from '../lib/model'

export default function Profile() {
  const nav = useNavigate()
  const { state, athlete, setAthlete, resetAll, logout, user, demo, isAdmin, isCoach, cloud } = useStore()
  const [confirmReset, setConfirm] = useState(false)

  const all = state.sessions.filter((s) => s.athleteId === athlete.id)
  const total = sum(all.map((s) => calcSRPE(s.duration, s.rpe)))
  const last30 = sessionsInRange(state.sessions, athlete.id, addDays(todayISO(), -29), todayISO())

  return (
    <div className="flex-1 flex flex-col bg-slate-50">
      <TopBar title="Profil" />

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 pb-6">
        {/* Sportchi */}
        <Card>
          <div className="flex items-center gap-3">
            <Avatar initials={athlete.initials} color={athlete.avatarColor} size={54} />
            <div className="min-w-0 flex-1">
              <h2 className="font-bold text-slate-900">{athlete.fullName}</h2>
              <p className="text-xs text-slate-500">{athlete.group}</p>
              <div className="flex gap-1.5 mt-1.5">
                <Badge color="#be185d" bg="#fce7f3">{athlete.level}</Badge>
                <Badge color="#475569" bg="#f1f5f9">{athlete.age} yosh</Badge>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-slate-100">
            <Stat label="Mashg'ulot" value={String(all.length)} />
            <Stat label="Jami AU" value={total >= 1000 ? `${(total / 1000).toFixed(1)}k` : String(total)} />
            <Stat label="30 kunda" value={String(last30.length)} />
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-[12.5px]">
            <KV k="Bazaviy haftalik yuklama" v={`${athlete.weeklyBaseAU.toLocaleString('uz')} AU`} />
            <KV k="Mos yozuvlar sRPE (bitta seans)" v={`${athlete.sRPERef.toLocaleString('uz')} AU`} />
            <KV k="Maksimal puls (220 − yosh)" v={`${220 - athlete.age} urish/min`} />
            <KV k="Tinch holatdagi puls" v={`${athlete.restingHR} urish/min`} />
          </div>
        </Card>

        {/* Sportchini almashtirish */}
        <div>
          <SectionTitle>Sportchini tanlash</SectionTitle>
          <Card className="!p-2">
            <div className="max-h-64 overflow-y-auto">
              {state.athletes.map((a) => (
                <button
                  key={a.id}
                  onClick={() => setAthlete(a.id)}
                  className={`w-full flex items-center gap-2.5 p-2 rounded-xl transition ${
                    a.id === athlete.id ? 'bg-brand-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <Avatar initials={a.initials} color={a.avatarColor} size={34} />
                  <div className="min-w-0 flex-1 text-left">
                    <p className="text-[13px] font-semibold text-slate-800 truncate">{a.fullName}</p>
                    <p className="text-[11px] text-slate-500">{a.age} yosh · {a.level}</p>
                  </div>
                  {a.id === athlete.id && (
                    <span className="w-2 h-2 rounded-full bg-brand-600 shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </Card>
        </div>

        {/* Bo'limlar */}
        <div>
          <SectionTitle>Bo'limlar</SectionTitle>
          <Card className="!p-0 overflow-hidden">
            {isAdmin && (
              <Item icon={<ShieldCheck size={18} />} label="Admin panel" onClick={() => nav('/admin')} />
            )}
            {isCoach && (
              <Item icon={<Users size={18} />} label="Murabbiy paneli" onClick={() => nav('/coach')} />
            )}
            <Item icon={<FileBarChart size={18} />} label="Hisobot va eksport" onClick={() => nav('/report')} />
            <Item icon={<BookOpen size={18} />} label="Model va formulalar" onClick={() => nav('/model')} last />
          </Card>
        </div>

        {/* Joriy hisob */}
        <div>
          <SectionTitle>Hisob</SectionTitle>
          <Card>
            {user ? (
              <>
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-10 h-10 rounded-full grid place-items-center text-white text-[13px] font-bold shrink-0"
                    style={{
                      background: user.role === 'admin' ? '#7c3aed'
                        : user.role === 'murabbiy' ? '#0891b2' : '#db2777',
                    }}
                  >
                    {user.fullName.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-semibold text-slate-900 truncate">
                      {user.fullName}
                    </p>
                    <p className="text-[11.5px] text-slate-500">@{user.username}</p>
                  </div>
                  <Badge
                    color={user.role === 'admin' ? '#7c3aed' : user.role === 'murabbiy' ? '#0891b2' : '#db2777'}
                    bg={user.role === 'admin' ? '#ede9fe' : user.role === 'murabbiy' ? '#cffafe' : '#fce7f3'}
                  >
                    {ROLE_LABELS[user.role]}
                  </Badge>
                </div>
                <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-slate-100">
                  {cloud.configured
                    ? <Cloud size={14} className="text-brand-600" />
                    : <CloudOff size={14} className="text-slate-400" />}
                  <span className="text-[11px] text-slate-500">
                    {cloud.configured
                      ? cloud.online ? 'Markaziy bazaga ulangan' : 'Markaziy baza javob bermayapti — lokal rejim'
                      : 'Lokal rejim — ma\'lumot shu qurilmada'}
                  </span>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2.5">
                <UserCircle size={34} className="text-slate-300 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[13.5px] font-semibold text-slate-800">Demo rejim</p>
                  <p className="text-[11.5px] text-slate-500">
                    Hisobsiz ko'rish. Barcha imkoniyatlar ochiq.
                  </p>
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Ma'lumot */}
        <Card className="!bg-slate-100 !shadow-none">
          <p className="text-[11.5px] text-slate-600 leading-relaxed flex items-start gap-2">
            <Info size={14} className="mt-0.5 shrink-0" />
            <span>
              Barcha ma'lumotlar faqat shu qurilmada saqlanadi. Ilova internetsiz ishlaydi.
              Ma'lumotni tiklash yoki boshqa qurilmaga ko'chirish uchun hisobotni Excel
              ko'rinishida eksport qiling.
            </span>
          </p>
        </Card>

        {/* Xavfli amallar */}
        <div className="space-y-2 pt-1">
          {!confirmReset ? (
            <button
              className="w-full btn py-3 bg-white border border-slate-200 text-slate-600 text-[13px]"
              onClick={() => setConfirm(true)}
            >
              <RotateCcw size={15} /> Tizimni boshlang'ich holatga qaytarish
            </button>
          ) : (
            <Card className="!bg-rose-50 border border-rose-200 !shadow-none">
              <p className="text-[12.5px] text-rose-800 leading-snug">
                Barcha mashg'ulotlar, sportchilar, foydalanuvchilar va model sozlamalari
                o'chirilib, tizim boshlang'ich holatga qaytariladi. Davom etasizmi?
              </p>
              <div className="grid grid-cols-2 gap-2 mt-3">
                <button
                  className="btn-sm bg-white border border-slate-200 text-slate-600 py-2.5"
                  onClick={() => setConfirm(false)}
                >
                  Bekor qilish
                </button>
                <button
                  className="btn-sm bg-rose-600 text-white py-2.5"
                  onClick={() => { resetAll(); setConfirm(false) }}
                >
                  Ha, tiklansin
                </button>
              </div>
            </Card>
          )}

          <button
            className="w-full btn py-3 bg-white border border-slate-200 text-slate-600 text-[13px]"
            onClick={logout}
          >
            <LogOut size={15} /> Chiqish
          </button>
        </div>

        {/* Dastur haqida */}
        <div>
          <SectionTitle>Dastur haqida</SectionTitle>
          <Card>
            <div className="flex items-start gap-2.5">
              <Award size={18} className="text-brand-700 mt-0.5 shrink-0" />
              <p className="text-[12.5px] font-semibold text-slate-900 leading-snug">
                {APP_NAME}
              </p>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-100 space-y-2 text-[12px]">
              <KV k="Guvohnoma raqami" v={`№ ${CERTIFICATE.number}`} />
              <KV k="Ro'yxatdan o'tkazilgan" v={CERTIFICATE.registeredAt} />
              <KV k="Talabnoma raqami" v={CERTIFICATE.applicationNo} />
              <KV k="Versiya" v={APP_VERSION} />
            </div>

            <div className="mt-3 pt-3 border-t border-slate-100">
              <p className="text-[11px] text-slate-500 mb-1.5">Mualliflar va huquq egalari</p>
              <ul className="space-y-1">
                {CERTIFICATE.holders.map((h) => (
                  <li key={h} className="text-[12px] text-slate-800">{h}</li>
                ))}
              </ul>
            </div>

            <p className="text-[10.5px] text-slate-400 mt-3 pt-3 border-t border-slate-100 leading-relaxed">
              {CERTIFICATE.authority} · {CERTIFICATE.registry}
            </p>
          </Card>
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center">
      <p className="text-lg font-bold tnum text-slate-900">{value}</p>
      <p className="text-[10.5px] text-slate-500">{label}</p>
    </div>
  )
}

function KV({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-slate-500">{k}</span>
      <span className="font-semibold tnum text-slate-800 shrink-0">{v}</span>
    </div>
  )
}

function Item({
  icon, label, onClick, last,
}: { icon: React.ReactNode; label: string; onClick: () => void; last?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3.5 py-3.5 text-left hover:bg-slate-50 transition ${
        last ? '' : 'border-b border-slate-100'
      }`}
    >
      <span className="text-brand-700">{icon}</span>
      <span className="text-[13.5px] text-slate-800 flex-1">{label}</span>
      <ChevronRight size={17} className="text-slate-300" />
    </button>
  )
}
