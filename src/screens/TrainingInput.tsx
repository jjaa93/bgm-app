import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Clock, HeartPulse, Moon, Activity, Flame, Dumbbell, Sparkles,
  AlertTriangle, CalendarDays, Target, XCircle,
} from 'lucide-react'
import { useStore } from '../store'
import { TopBar, Card, ScorePicker, Badge } from '../components/ui'
import { calcSRPE, calcBGMYKI, zoneByRPE, interpretIndex, todayISO, uid } from '../lib/model'
import { getSettings } from '../lib/settings'
import type { Session, SessionType } from '../lib/types'

const TYPES: SessionType[] = [
  'UJT', 'MJT', 'Texnika', 'Xoreografiya', 'Kombinatsiya', 'Tiklanish', 'Musobaqa modeli',
]

const RECOVERY_LABELS = ['Juda yomon', 'Yomon', 'O\'rtacha', 'Yaxshi', 'A\'lo']
const FATIGUE_LABELS = ['Charchoq yo\'q', 'Yengil', 'O\'rtacha', 'Kuchli', 'Juda kuchli']
const LOAD_LABELS = ['Juda yengil', 'Yengil', 'O\'rtacha', 'Og\'ir', 'Juda og\'ir']

export default function TrainingInput() {
  const nav = useNavigate()
  const { athlete, addSession } = useStore()

  const [date, setDate] = useState(todayISO())
  const [duration, setDuration] = useState(() => getSettings().sessionMinutes)
  const [rpe, setRpe] = useState(6)
  const [avgHR, setAvgHR] = useState(128)
  const [intensityCoef, setIntensity] = useState(4)
  const [recovery, setRecovery] = useState(4)
  const [sleep, setSleep] = useState(4)
  const [physicalLoad, setPhysical] = useState(4)
  const [technicalLoad, setTechnical] = useState(3)
  const [fatigue, setFatigue] = useState(2)
  const [technicalErrors, setErrors] = useState(2)
  const [painFlag, setPain] = useState(false)
  const [type, setType] = useState<SessionType>('Texnika')

  const draft: Session = {
    id: uid(), athleteId: athlete.id, date, duration, rpe, avgHR, intensityCoef,
    recovery, physicalLoad, technicalLoad, sleep, fatigue, technicalErrors, painFlag, type,
  }

  const live = useMemo(() => {
    const sRPE = calcSRPE(duration, rpe)
    const { bgmyki } = calcBGMYKI(draft, athlete)
    return { sRPE, bgmyki, zone: zoneByRPE(rpe), interp: interpretIndex(bgmyki) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duration, rpe, intensityCoef, recovery, physicalLoad, technicalLoad, athlete])

  function save() {
    addSession(draft)
    nav(`/result/${draft.id}`, { replace: true })
  }

  const zoneColor = live.zone.color

  return (
    <div className="flex-1 flex flex-col bg-slate-50">
      <TopBar
        title="Mashg'ulot rejasi"
        subtitle="Ma'lumotlarni kiritish"
        back
        right={<CalendarDays size={19} className="mr-1 opacity-80" />}
      />

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 pb-40">
        {/* Sana va tur */}
        <Card className="space-y-3">
          <div>
            <label className="field-label mb-1.5">
              <CalendarDays size={15} className="text-brand-600" /> Sana
            </label>
            <input
              type="date"
              className="input"
              value={date}
              max={todayISO()}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label mb-1.5">
              <Target size={15} className="text-brand-600" /> Mashg'ulot turi
            </label>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1 pb-0.5">
              {TYPES.map((t) => (
                <button
                  key={t}
                  onClick={() => setType(t)}
                  className={`shrink-0 px-3 py-2 rounded-lg text-xs font-semibold border transition ${
                    type === t
                      ? 'bg-brand-700 text-white border-brand-700'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* Davomiylik */}
        <Card>
          <label className="field-label mb-2">
            <Clock size={15} className="text-brand-600" /> Mashg'ulot davomiyligi (daqiqa)
          </label>
          <p className="text-[11px] text-slate-500 mb-2">
            Standart: {getSettings().sessionMinutes} daqiqa (1 soat{' '}
            {getSettings().sessionMinutes - 60} daqiqa)
          </p>
          <div className="flex items-center gap-2">
            <button
              className="w-11 h-11 rounded-xl border border-slate-200 bg-white text-lg font-bold text-slate-600"
              onClick={() => setDuration((d) => Math.max(10, d - 5))}
            >−</button>
            <input
              type="number"
              className="input text-center text-lg font-bold tnum"
              value={duration}
              min={10} max={300} step={5}
              onChange={(e) => setDuration(Math.max(10, Math.min(300, +e.target.value || 0)))}
            />
            <button
              className="w-11 h-11 rounded-xl border border-slate-200 bg-white text-lg font-bold text-slate-600"
              onClick={() => setDuration((d) => Math.min(300, d + 5))}
            >+</button>
          </div>
        </Card>

        {/* RPE */}
        <Card>
          <div className="flex items-center justify-between mb-2">
            <label className="field-label">
              <Activity size={15} className="text-brand-600" /> RPE (0–10)
            </label>
            <span
              className="text-sm font-bold tnum px-2.5 py-1 rounded-lg"
              style={{ color: zoneColor, background: live.zone.bg }}
            >
              {rpe}
            </span>
          </div>
          <input
            type="range" min={0} max={10} step={1}
            value={rpe}
            onChange={(e) => setRpe(+e.target.value)}
            className="w-full"
            style={{
              background: `linear-gradient(to right, ${zoneColor} ${rpe * 10}%, #e2e8f0 ${rpe * 10}%)`,
            }}
          />
          <div className="flex justify-between text-[10px] text-slate-400 mt-1 px-0.5">
            <span>0 — dam</span><span>5 — o'rtacha</span><span>10 — maksimal</span>
          </div>
          <p className="text-[11px] mt-2 font-medium" style={{ color: zoneColor }}>
            {live.zone.id} · {live.zone.name} — {live.zone.purpose}
          </p>
        </Card>

        {/* Puls */}
        <Card>
          <label className="field-label mb-2">
            <HeartPulse size={15} className="text-rose-500" /> O'rtacha puls (urish/min)
          </label>
          <input
            type="number"
            className="input tnum"
            value={avgHR}
            min={50} max={220}
            onChange={(e) => setAvgHR(Math.max(50, Math.min(220, +e.target.value || 0)))}
          />
          <p className="text-[11px] text-slate-500 mt-1.5">
            HRmax = {220 - athlete.age} urish/min ({athlete.age} yosh) ·{' '}
            {Math.round((avgHR / (220 - athlete.age)) * 100)}% HRmax
          </p>
        </Card>

        {/* Ball bilan baholanadigan ko'rsatkichlar */}
        <Card className="space-y-4">
          <ScoreRow
            icon={<Flame size={15} className="text-orange-500" />}
            label="Intensivlik koeffitsiyenti"
            hint="Tashqi yuklama hisobi uchun"
            value={intensityCoef} onChange={setIntensity} labels={LOAD_LABELS}
          />
          <ScoreRow
            icon={<Moon size={15} className="text-indigo-500" />}
            label="Tiklanish darajasi"
            hint={RECOVERY_LABELS[recovery - 1]}
            value={recovery} onChange={setRecovery} labels={RECOVERY_LABELS}
          />
          <ScoreRow
            icon={<Moon size={15} className="text-sky-500" />}
            label="Uyqu sifati"
            value={sleep} onChange={setSleep} labels={RECOVERY_LABELS}
          />
          <ScoreRow
            icon={<Dumbbell size={15} className="text-emerald-600" />}
            label="Jismoniy yuklama"
            value={physicalLoad} onChange={setPhysical} labels={LOAD_LABELS}
          />
          <ScoreRow
            icon={<Sparkles size={15} className="text-violet-500" />}
            label="Texnik yuklama"
            value={technicalLoad} onChange={setTechnical} labels={LOAD_LABELS}
          />
          <ScoreRow
            icon={<Activity size={15} className="text-amber-600" />}
            label="Charchoq darajasi"
            hint={FATIGUE_LABELS[fatigue - 1]}
            value={fatigue} onChange={setFatigue} labels={FATIGUE_LABELS}
          />
        </Card>

        {/* Texnik xatolar va og'riq */}
        <Card className="space-y-3">
          <div>
            <label className="field-label mb-2">
              <XCircle size={15} className="text-slate-500" /> Texnik xatolar soni (ekspert bahosi)
            </label>
            <div className="flex items-center gap-2">
              <button
                className="w-11 h-11 rounded-xl border border-slate-200 text-lg font-bold text-slate-600"
                onClick={() => setErrors((v) => Math.max(0, v - 1))}
              >−</button>
              <input
                type="number" className="input text-center font-bold tnum"
                value={technicalErrors} min={0} max={20}
                onChange={(e) => setErrors(Math.max(0, Math.min(20, +e.target.value || 0)))}
              />
              <button
                className="w-11 h-11 rounded-xl border border-slate-200 text-lg font-bold text-slate-600"
                onClick={() => setErrors((v) => Math.min(20, v + 1))}
              >+</button>
            </div>
          </div>

          <button
            onClick={() => setPain((p) => !p)}
            className={`w-full flex items-center justify-between gap-2 rounded-xl px-3.5 py-3 border transition ${
              painFlag
                ? 'bg-rose-50 border-rose-300 text-rose-700'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <span className="flex items-center gap-2 text-sm font-medium">
              <AlertTriangle size={16} className={painFlag ? 'text-rose-600' : 'text-slate-400'} />
              Og'riq yoki shikastlanish belgisi
            </span>
            <span
              className={`w-11 h-6 rounded-full transition relative ${
                painFlag ? 'bg-rose-500' : 'bg-slate-300'
              }`}
            >
              <span
                className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${
                  painFlag ? 'left-[22px]' : 'left-0.5'
                }`}
              />
            </span>
          </button>
        </Card>
      </div>

      {/* Jonli hisob + saqlash */}
      <div
        className="sticky bottom-0 bg-white border-t border-slate-200 px-4 pt-3 pb-4 space-y-3"
        style={{ paddingBottom: 'calc(1rem + var(--safe-bottom))' }}
      >
        <div className="flex items-center justify-between text-sm">
          <div>
            <span className="text-slate-500 text-xs">Ichki yuklama (sRPE)</span>
            <p className="font-bold tnum text-slate-900">
              {live.sRPE.toLocaleString('uz')} AU
              <span className="text-xs font-medium text-slate-400"> = {duration} × {rpe}</span>
            </p>
          </div>
          <div className="text-right">
            <span className="text-slate-500 text-xs">Yuklama indeksi</span>
            <p className="font-bold tnum" style={{ color: live.interp.color }}>
              {live.bgmyki.toFixed(2)}{' '}
              <Badge color={live.interp.color} bg={live.interp.bg}>{live.interp.label}</Badge>
            </p>
          </div>
        </div>
        <button className="btn-primary w-full" onClick={save}>Saqlash va tahlil qilish</button>
      </div>
    </div>
  )
}

function ScoreRow({
  icon, label, hint, value, onChange, labels,
}: {
  icon: React.ReactNode
  label: string
  hint?: string
  value: number
  onChange: (v: number) => void
  labels?: string[]
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="field-label">{icon} {label}</label>
        <span className="text-xs font-semibold text-slate-500 tnum">{value}/5</span>
      </div>
      <ScorePicker value={value} onChange={onChange} labels={labels} />
      {hint && <p className="text-[11px] text-slate-400 mt-1">{hint}</p>}
    </div>
  )
}
