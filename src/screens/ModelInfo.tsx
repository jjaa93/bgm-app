import { useState } from 'react'
import {
  Target, CheckSquare, Sigma, Layers, CalendarRange, GitBranch, Trophy, Activity,
} from 'lucide-react'
import { TopBar, Card, Segmented } from '../components/ui'
import { zones, microcycle, mesocycle, weights } from '../lib/model'

type Tab = 'maqsad' | 'formula' | 'zona' | 'algoritm' | 'natija'

export default function ModelInfo() {
  const [tab, setTab] = useState<Tab>('maqsad')

  return (
    <div className="flex-1 flex flex-col bg-slate-50">
      <TopBar
        title="Model va formulalar"
        subtitle="Individual-differensial optimallashtirish"
        back
      />

      <div className="px-4 pt-3 overflow-x-auto no-scrollbar">
        <div className="min-w-[440px]">
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: 'maqsad', label: 'Maqsad' },
              { value: 'formula', label: 'Formulalar' },
              { value: 'zona', label: 'Zonalar' },
              { value: 'algoritm', label: 'Algoritm' },
              { value: 'natija', label: 'Natijalar' },
            ]}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 pb-8">
        {tab === 'maqsad' && <Maqsad />}
        {tab === 'formula' && <Formula />}
        {tab === 'zona' && <Zonalar />}
        {tab === 'algoritm' && <Algoritm />}
        {tab === 'natija' && <Natijalar />}
      </div>
    </div>
  )
}

/* ── Maqsad va vazifalar ─────────────────────────────── */

function Maqsad() {
  const vazifalar = [
    'Gimnastikachilarning individual imkoniyatlarini aniqlash.',
    'Yuklamani kompleks ko\'rsatkichlar asosida hisoblash.',
    'Yuklamani zonalash va differensiallashtirish.',
    'Monitoring va tahlil asosida yuklamani tuzatish.',
    'Samaradorlikni baholash va natijalarni amaliyotga joriy etish.',
  ]
  const bosqichlar = [
    ['Diagnostika', 'Jismoniy + texnik + funksional + psixologik boshlang\'ich baholash'],
    ['Individual profil', 'Sportchining kuchli va zaif tomonlari, yuklama profili'],
    ['Yuklama rejalashtirish', 'Hajm, intensivlik, davomiylik, murakkablik'],
    ['Mashg\'ulot jarayoni', 'Zonali yuklama (Z1–Z4)'],
    ['Monitoring va tahlil', 'RPE, puls, texnik sifat, tiklanish'],
    ['Korreksiya', 'Yuklamani tuzatish (↑ / = / ↓)'],
    ['Natija', 'Jismoniy, texnik, funksional rivojlanish va sport natijasi'],
  ]

  return (
    <>
      <Card>
        <H icon={<Target size={16} />}>Maqsad</H>
        <p className="text-[13px] text-slate-700 leading-relaxed mt-2">
          O'quv-mashq guruhidagi badiiy gimnastikachilarning mashg'ulot yuklamalarini
          individual-differensial boshqarish orqali jismoniy, texnik tayyorgarlik,
          tiklanish va sport natijasini optimallashtirish.
        </p>
      </Card>

      <Card>
        <H icon={<CheckSquare size={16} />}>Asosiy vazifalar</H>
        <ul className="mt-2 space-y-2">
          {vazifalar.map((v, i) => (
            <li key={i} className="flex items-start gap-2 text-[13px] text-slate-700">
              <span className="w-5 h-5 rounded-md bg-brand-50 text-brand-700 text-[11px]
                               font-bold grid place-items-center shrink-0 mt-0.5">
                {i + 1}
              </span>
              <span className="leading-snug">{v}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <H icon={<GitBranch size={16} />}>Modelning tuzilmasi</H>
        <ol className="mt-3 space-y-0">
          {bosqichlar.map(([t, d], i) => (
            <li key={t} className="flex gap-3">
              <div className="flex flex-col items-center shrink-0">
                <span className="w-7 h-7 rounded-full bg-brand-700 text-white text-[11px]
                                 font-bold grid place-items-center">{i + 1}</span>
                {i < bosqichlar.length - 1 && <span className="w-px flex-1 bg-brand-200 my-1" />}
              </div>
              <div className="pb-4 min-w-0">
                <p className="text-[13.5px] font-semibold text-slate-900 leading-tight">{t}</p>
                <p className="text-[11.5px] text-slate-500 leading-snug mt-0.5">{d}</p>
              </div>
            </li>
          ))}
        </ol>
      </Card>
    </>
  )
}

/* ── Formulalar ──────────────────────────────────────── */

function Formula() {
  const W = weights()
  const comps = [
    ['ITL', 'ichki trening yuklamasi', W.ITL, 'sRPE / individual mos yozuvlar'],
    ['TL', 'tashqi yuklama', W.TL, 'intensivlik koeffitsiyenti / 5'],
    ['TJ', 'tiklanish darajasi', W.TJ, '(5 − tiklanish balli) / 4'],
    ['JY', 'jismoniy yuklama', W.JY, '(ball − 1) / 4'],
    ['TT', 'texnik yuklama', W.TT, '(ball − 1) / 4'],
  ] as const

  return (
    <>
      <Card>
        <H icon={<Sigma size={16} />}>1. Ichki yuklama (sRPE)</H>
        <Eq>sRPE = Davomiylik (daq) × RPE (au)</Eq>
        <p className="text-[12px] text-slate-500 mt-2 leading-relaxed">
          Foster usuli. Masalan: 120 daqiqa × RPE 6 = <strong>720 AU</strong>.
        </p>
      </Card>

      <Card>
        <H icon={<Sigma size={16} />}>2. Tashqi yuklama (TL)</H>
        <Eq>TL = Davomiylik (daq) × intensivlik koeffitsiyenti (1–5)</Eq>
        <p className="text-[12px] text-slate-500 mt-2 leading-relaxed">
          Masalan: 120 daqiqa × 4 = <strong>480</strong>.
        </p>
      </Card>

      <Card>
        <H icon={<Sigma size={16} />}>3. Kompleks yuklama indeksi (BGMYKI)</H>
        <Eq>
          BGMYKI = 0,25·ITL + 0,20·TL + 0,20·TJ + 0,15·JY + 0,20·TT
        </Eq>
        <div className="mt-3 space-y-2">
          {comps.map(([k, name, w, norm]) => (
            <div key={k} className="flex items-start gap-2.5">
              <span className="w-10 shrink-0 text-[12px] font-bold text-brand-700 tnum">{k}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] text-slate-700">{name}</p>
                <p className="text-[11px] text-slate-400">{norm}</p>
              </div>
              <span className="text-[12px] font-semibold tnum text-slate-600 shrink-0">
                {w.toFixed(2)}
              </span>
            </div>
          ))}
        </div>
        <p className="text-[11.5px] text-slate-500 mt-3 pt-3 border-t border-slate-100 leading-relaxed">
          Har bir tarkibiy qism 0–1 oralig'iga keltiriladi, vazn koeffitsiyentlari
          yig'indisi 1,00 ga teng. Shuning uchun BGMYKI ham 0–1 oralig'ida bo'ladi.
        </p>
      </Card>

      <Card>
        <H icon={<Activity size={16} />}>Indeks talqini</H>
        <div className="mt-2 space-y-1.5">
          {[
            ['0,00 – 0,30', 'Past (tiklovchi)', '#0284c7'],
            ['0,30 – 0,50', 'Me\'yoriy', '#16a34a'],
            ['0,50 – 0,75', 'Optimal', '#16a34a'],
            ['0,75 – 0,88', 'Yuqori — diqqat', '#ea580c'],
            ['0,88 – 1,00', 'Haddan tashqari — xavf', '#dc2626'],
          ].map(([r, l, c]) => (
            <div key={r} className="flex items-center gap-2.5">
              <span className="w-1.5 h-6 rounded-full shrink-0" style={{ background: c }} />
              <span className="text-[12px] tnum text-slate-500 w-[84px] shrink-0">{r}</span>
              <span className="text-[12.5px] font-medium" style={{ color: c }}>{l}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <H icon={<CalendarRange size={16} />}>4 haftalik mezotsikl (3+1)</H>
        <div className="mt-2 space-y-1.5">
          {mesocycle(3000).map((w) => (
            <div key={w.week} className="flex items-center gap-2.5">
              <span
                className="w-6 h-6 rounded-lg grid place-items-center text-[11px] font-bold text-white shrink-0"
                style={{ background: w.color }}
              >{w.week}</span>
              <span className="text-[12.5px] text-slate-700 flex-1">{w.goal}</span>
              <span className="text-[12px] tnum text-slate-500">{w.percentLabel}</span>
              <span className="text-[12.5px] font-bold tnum text-slate-800 w-[76px] text-right">
                {w.auLabel} AU
              </span>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-400 mt-2.5">
          Misol: bazaviy haftalik yuklama 3 000 AU bo'lgan holat uchun.
        </p>
      </Card>
    </>
  )
}

/* ── Zonalar ─────────────────────────────────────────── */

function Zonalar() {
  return (
    <>
      <Card className="!p-0 overflow-hidden">
        {zones().map((z) => (
          <div key={z.id} className="p-3.5 border-b border-slate-100 last:border-0">
            <div className="flex items-center gap-2.5">
              <span
                className="w-9 h-9 rounded-xl grid place-items-center font-bold shrink-0"
                style={{ background: z.bg, color: z.color }}
              >{z.id.replace('Z', '')}</span>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-[14px]" style={{ color: z.color }}>
                  {z.id} — {z.name}
                </p>
                <p className="text-[11.5px] text-slate-500">{z.purpose}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-2.5">
              <Box label="RPE" value={`${z.rpeRange[0]}–${z.rpeRange[1]}`} />
              <Box label="Puls (%HRmax)" value={`${z.hrRange[0]}–${z.hrRange[1]}%`} />
            </div>
          </div>
        ))}
      </Card>

      <Card>
        <H icon={<Layers size={16} />}>Haftalik mikrotsikl</H>
        <div className="mt-2.5 space-y-1.5">
          {microcycle().map((d) => (
            <div key={d.short} className="flex items-center gap-2.5">
              <span className="w-1.5 h-8 rounded-full shrink-0" style={{ background: d.color }} />
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-semibold text-slate-800">{d.name}</p>
                <p className="text-[11px] text-slate-500 truncate">{d.content}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[11.5px] font-semibold text-slate-700">{d.intensity}</p>
                <p className="text-[11px] text-slate-400">{d.rpe}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </>
  )
}

/* ── Qaror algoritmi ─────────────────────────────────── */

function Algoritm() {
  const rules = [
    { n: 1, if: 'RPE ≤ 5 + tiklanish yaxshi + texnik sifat yaxshi', then: 'Yuklama 5–10% oshiriladi', c: '#16a34a', bg: '#dcfce7' },
    { n: 2, if: 'RPE 6–7 + tiklanish o\'rtacha', then: 'Yuklama saqlanadi', c: '#ca8a04', bg: '#fef9c3' },
    { n: 3, if: 'RPE ≥ 8 + tiklanish pasaygan', then: 'Yuklama 10–20% kamaytiriladi', c: '#ea580c', bg: '#ffedd5' },
    { n: 4, if: 'RPE ≥ 8 + texnik xatolar ko\'paygan', then: 'Jismoniy yuklama kamaytiriladi, texnik mashqlar qoldiriladi', c: '#dc2626', bg: '#fee2e2' },
    { n: 5, if: 'Tiklanish past + og\'riq/charchoq belgisi', then: 'Yuqori intensiv yuklama berilmaydi, tibbiy mutaxassis bahosi talab qilinadi', c: '#7c3aed', bg: '#ede9fe' },
  ]

  return (
    <>
      <Card className="!bg-brand-50 !shadow-none border border-brand-100">
        <p className="text-[12.5px] text-brand-900 leading-relaxed">
          Algoritm har bir mashg'ulotdan keyin avtomatik ishga tushadi. Qoidalar
          yuqoridan pastga emas, <strong>xavf darajasi bo'yicha</strong> tekshiriladi:
          avval 5-qoida, so'ng 4, 3, 2 va 1. Shu tufayli sog'liqqa oid belgi
          boshqa barcha shartlardan ustun turadi.
        </p>
      </Card>

      {rules.map((r) => (
        <Card key={r.n} className="!p-0 overflow-hidden">
          <div className="flex">
            <div className="w-1.5 shrink-0" style={{ background: r.c }} />
            <div className="p-3.5 min-w-0 flex-1">
              <div className="flex items-start gap-2">
                <span
                  className="w-6 h-6 rounded-lg grid place-items-center text-[11px] font-bold shrink-0"
                  style={{ background: r.bg, color: r.c }}
                >{r.n}</span>
                <div className="min-w-0">
                  <p className="text-[12.5px] text-slate-700">
                    <strong className="text-slate-900">Agar:</strong> {r.if}
                  </p>
                  <p className="text-[12.5px] mt-1.5 font-medium" style={{ color: r.c }}>
                    → {r.then}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Card>
      ))}
    </>
  )
}

/* ── Kutilayotgan natijalar ──────────────────────────── */

function Natijalar() {
  const items = [
    'Jismoniy tayyorgarlik ko\'rsatkichlari 15–25% ga oshadi.',
    'Texnik elementlar aniqligi 10–20% ga yaxshilanadi.',
    'Tiklanish va psixologik holat barqarorlashadi.',
    'Mashg\'ulot yuklamasi samaradorligi oshadi.',
    'Musobaqa natijasi va sport mahorati yaxshilanadi.',
  ]
  const measures: [string, string, string][] = [
    ['Jismoniy tayyorgarlik', 'Kuch, tezkor-kuch, egiluvchanlik, koordinatsiya, maxsus chidamlilik', 'Testlar (plank, sakrash, shpagat, 6 daq. yugurish)'],
    ['Texnik tayyorgarlik', 'Element aniqligi, kombinatsiya sifati, texnik xatolar soni', 'Ekspert bahosi, video tahlil'],
    ['Funksional holat', 'Yurak urish chastotasi, sRPE, tiklanish tezligi', 'Pulsometr, RPE shkalasi, HRV'],
    ['Psixologik holat', 'Charchoq, motivatsiya, mashg\'ulotga tayyorlik', 'So\'rovnoma (1–5 ball)'],
    ['Sport natijasi', 'Ekspert bahosi, musobaqa kombinatsiyasi, umumiy ball', 'Musobaqa, nazorat topshiriqlari'],
  ]

  return (
    <>
      <Card>
        <H icon={<Trophy size={16} />}>Kutilayotgan natijalar</H>
        <ul className="mt-2.5 space-y-2">
          {items.map((t, i) => (
            <li key={i} className="flex items-start gap-2 text-[13px] text-slate-700">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-600 mt-1.5 shrink-0" />
              <span className="leading-snug">{t}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <H icon={<Activity size={16} />}>Ko'rsatkichlar va o'lchash usullari</H>
        <div className="mt-2.5 space-y-3">
          {measures.map(([dir, ind, how]) => (
            <div key={dir} className="pb-3 border-b border-slate-100 last:border-0 last:pb-0">
              <p className="text-[13px] font-bold text-slate-900">{dir}</p>
              <p className="text-[12px] text-slate-600 mt-0.5 leading-snug">{ind}</p>
              <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                O'lchash: {how}
              </p>
            </div>
          ))}
        </div>
      </Card>

      <Card className="!bg-gradient-to-br from-brand-600 to-brand-800 !shadow-lift">
        <p className="text-center text-white font-bold text-[14px] leading-relaxed">
          Sog'lom, barqaror, o'z imkoniyatini to'liq namoyon eta oladigan
          badiiy gimnastikachi!
        </p>
      </Card>
    </>
  )
}

/* ── Yordamchi komponentlar ──────────────────────────── */

function H({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <h3 className="flex items-center gap-2 text-[13.5px] font-bold text-slate-900">
      <span className="text-brand-700">{icon}</span>
      {children}
    </h3>
  )
}

function Eq({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-2.5 rounded-xl bg-slate-900 text-white px-3.5 py-3 text-[12.5px]
                    font-mono leading-relaxed overflow-x-auto no-scrollbar">
      {children}
    </div>
  )
}

function Box({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 px-2.5 py-2">
      <p className="text-[10px] text-slate-500">{label}</p>
      <p className="text-[13px] font-bold tnum text-slate-800">{value}</p>
    </div>
  )
}
