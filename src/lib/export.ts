/**
 * Hisobotni Excel (.xlsx) va PDF ko'rinishida eksport qilish.
 */

import type { Athlete, Session } from './types'
import {
  calcSRPE, calcTL, calcBGMYKI, evaluateInContext, zoneByRPE, efficiency,
  sum, avg, fmtDate,
} from './model'

/**
 * PDF standart shriftlari tipografik apostroflarni to'g'ri ko'rsatmasligi mumkin,
 * shuning uchun ular oddiy apostrofga almashtiriladi.
 */
function pdfSafe(s: string): string {
  return s
    .replace(/[‘’ʻʼ']/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
}

interface ReportInput {
  athlete: Athlete
  sessions: Session[]
  all: Session[]
  from: string
  to: string
}

function buildRows({ athlete, sessions, all }: ReportInput) {
  return sessions.map((s) => {
    const r = evaluateInContext(s, athlete, all)
    return {
      Sana: s.date,
      Turi: s.type,
      'Davomiyligi (daq)': s.duration,
      RPE: s.rpe,
      'sRPE (AU)': calcSRPE(s.duration, s.rpe),
      'TL (tashqi)': calcTL(s.duration, s.intensityCoef),
      'Puls (urish/min)': s.avgHR,
      '% HRmax': r.hrPercent,
      Zona: `${r.zone.id} - ${r.zone.name}`,
      BGMYKI: r.bgmyki,
      Talqin: r.interpretation.label,
      Tiklanish: s.recovery,
      Uyqu: s.sleep,
      Charchoq: s.fatigue,
      'Jismoniy yuklama': s.physicalLoad,
      'Texnik yuklama': s.technicalLoad,
      'Texnik xatolar': s.technicalErrors,
      "Og'riq belgisi": s.painFlag ? 'Ha' : "Yo'q",
      Qaror: `${r.decision.rule}-qoida: ${r.decision.action}`,
    }
  })
}

function summary({ athlete, sessions, from, to }: ReportInput) {
  const totalAU = sum(sessions.map((s) => calcSRPE(s.duration, s.rpe)))
  const eff = efficiency(sessions, athlete)
  return [
    ['Hisobot', 'Mashgulot yuklamalari tahlili'],
    ['Sportchi', athlete.fullName],
    ['Yoshi', `${athlete.age} yosh`],
    ['Guruh', athlete.group],
    ['Darajasi', athlete.level],
    ['Davr', `${from} - ${to}`],
    ['Mashgulotlar soni', sessions.length],
    ['Jami yuklama (AU)', totalAU],
    ['Ortacha sRPE (AU)', Math.round(avg(sessions.map((s) => calcSRPE(s.duration, s.rpe))))],
    ['Ortacha RPE', Math.round(avg(sessions.map((s) => s.rpe)) * 10) / 10],
    ['Ortacha puls', Math.round(avg(sessions.map((s) => s.avgHR)))],
    ['Ortacha tiklanish (1-5)', Math.round(avg(sessions.map((s) => s.recovery)) * 10) / 10],
    ['Ortacha BGMYKI', Math.round(avg(sessions.map((s) => calcBGMYKI(s, athlete).bgmyki)) * 100) / 100],
    ['Texnik sifat (%)', eff.technical],
    ['Tiklanish (%)', eff.recovery],
    ['Moslashuv (%)', eff.adaptation],
  ]
}

/* ── Excel ─────────────────────────────────────────────── */

export async function exportExcel(input: ReportInput) {
  const XLSX = await import('xlsx')
  const wb = XLSX.utils.book_new()

  const wsSum = XLSX.utils.aoa_to_sheet(summary(input))
  wsSum['!cols'] = [{ wch: 26 }, { wch: 38 }]
  XLSX.utils.book_append_sheet(wb, wsSum, 'Umumiy')

  const rows = buildRows(input)
  const wsData = XLSX.utils.json_to_sheet(rows)
  wsData['!cols'] = Object.keys(rows[0] ?? { a: 1 }).map((k) => ({
    wch: Math.max(12, Math.min(34, k.length + 4)),
  }))
  XLSX.utils.book_append_sheet(wb, wsData, 'Mashgulotlar')

  // Zonalar bo'yicha jamlanma
  const zoneAgg = ['Z1', 'Z2', 'Z3', 'Z4'].map((z) => {
    const list = input.sessions.filter((s) => zoneByRPE(s.rpe).id === z)
    return {
      Zona: z,
      "Mashgulotlar soni": list.length,
      'Jami AU': sum(list.map((s) => calcSRPE(s.duration, s.rpe))),
      'Ulushi (%)': input.sessions.length
        ? Math.round((list.length / input.sessions.length) * 100) : 0,
    }
  })
  const wsZone = XLSX.utils.json_to_sheet(zoneAgg)
  wsZone['!cols'] = [{ wch: 10 }, { wch: 20 }, { wch: 12 }, { wch: 12 }]
  XLSX.utils.book_append_sheet(wb, wsZone, 'Zonalar')

  const name = `Hisobot_${input.athlete.fullName.replace(/\s+/g, '_')}_${input.from}_${input.to}.xlsx`
  XLSX.writeFile(wb, name)
  return name
}

/* ── PDF ───────────────────────────────────────────────── */

export async function exportPDF(input: ReportInput) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ])
  const { athlete, sessions, from, to } = input
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })

  doc.setFontSize(15)
  doc.setFont('helvetica', 'bold')
  doc.text(pdfSafe("Mashg'ulot yuklamalari tahlili"), 14, 16)

  doc.setFontSize(9.5)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(90)
  doc.text(
    pdfSafe(
      `${athlete.fullName} | ${athlete.age} yosh | ${athlete.level} | ${athlete.group}`,
    ),
    14, 22,
  )
  doc.text(pdfSafe(`Davr: ${fmtDate(from)} - ${fmtDate(to)}`), 14, 27)
  doc.setTextColor(0)

  // Umumiy ko'rsatkichlar
  autoTable(doc, {
    startY: 32,
    head: [[pdfSafe("Ko'rsatkich"), 'Qiymat']],
    body: summary(input).slice(6).map((r) => [pdfSafe(String(r[0])), pdfSafe(String(r[1]))]),
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 1.8 },
    headStyles: { fillColor: [29, 51, 212], halign: 'left' },
    columnStyles: { 0: { cellWidth: 58 }, 1: { cellWidth: 36 } },
    margin: { left: 14 },
    tableWidth: 94,
  })

  // Mashg'ulotlar jadvali
  const rows = buildRows(input)
  const cols = [
    'Sana', 'Turi', 'Davomiyligi (daq)', 'RPE', 'sRPE (AU)', 'Puls (urish/min)',
    'Zona', 'BGMYKI', 'Talqin', 'Tiklanish', 'Texnik xatolar',
  ] as const

  autoTable(doc, {
    startY: 32,
    margin: { left: 114, right: 10 },
    head: [cols.map((c) => pdfSafe(c))],
    body: rows.map((r) => cols.map((c) => pdfSafe(String((r as any)[c])))),
    theme: 'striped',
    styles: { fontSize: 7, cellPadding: 1.3, overflow: 'linebreak' },
    headStyles: { fillColor: [29, 51, 212], fontSize: 7 },
  })

  const y = (doc as any).lastAutoTable?.finalY ?? 120
  doc.setFontSize(7.5)
  doc.setTextColor(120)
  doc.text(
    pdfSafe(
      'BGMYKI = 0,25*ITL + 0,20*TL + 0,20*TJ + 0,15*JY + 0,20*TT   |   ' +
      'sRPE = davomiylik (daq) x RPE   |   Zonalar: Z1 tiklovchi, Z2 rivojlantiruvchi, ' +
      'Z3 yuqori, Z4 maksimalga yaqin',
    ),
    14, Math.min(y + 6, 200),
  )

  const name = `Hisobot_${athlete.fullName.replace(/\s+/g, '_')}_${from}_${to}.pdf`
  try {
    doc.save(name)
  } catch {
    // Ba'zi WebView muhitlarida to'g'ridan-to'g'ri yuklab olish ishlamaydi
    const url = doc.output('bloburl') as unknown as string
    window.open(url, '_blank')
  }
  return name
}
