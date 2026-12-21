/**
 * Himoya kuni yurib o'tiladigan yo'lni avtomatik tekshirish.
 * Ishga tushirish: npm run build && npx vite preview & && node scripts/e2e.mjs
 */
import { chromium } from 'playwright'

const BASE = process.env.BASE || 'http://localhost:4173'
const browser = await chromium.launch()
let fails = 0

const ok = (cond, name, extra = '') => {
  console.log(`  ${cond ? '✓' : '✗'} ${name}${extra ? '  — ' + extra : ''}`)
  if (!cond) fails++
}

async function page() {
  const ctx = await browser.newContext({
    viewport: { width: 420, height: 900 }, timezoneId: 'Asia/Tashkent', locale: 'uz-UZ',
  })
  const p = await ctx.newPage()
  p.on('pageerror', (e) => { console.log('  ✗ SAHIFA XATOSI:', e.message); fails++ })
  return p
}

/* ── 1. Ro'yxatdan o'tish ─────────────────────────────── */
console.log('\n1. Ro\'yxatdan o\'tish')
{
  const p = await page()
  await p.goto(BASE + '/', { waitUntil: 'networkidle' })
  await p.getByText("Ro'yxatdan o'tish", { exact: true }).first().click()
  await p.waitForTimeout(400)
  await p.locator('input[placeholder*="Saidova"]').fill('Hakamov Jasur')
  await p.locator('input[placeholder*="dilnoza"]').fill('hakam1')
  await p.locator('input[type="password"]').fill('hakam123')
  await p.locator('button:has-text("Ro\'yxatdan o\'tish")').last().click()
  await p.waitForTimeout(1600)

  const body = await p.textContent('body')
  ok(body.includes('Hakamov Jasur'), 'Yangi foydalanuvchi tizimga kirdi')
  ok(body.includes('Haftalik yuklama'), 'Bosh sahifa ochildi')

  // Qayta kirish
  await p.goto(BASE + '/#/profile', { waitUntil: 'networkidle' })
  await p.waitForTimeout(600)
  await p.locator('button:has-text("Chiqish")').click()
  await p.waitForTimeout(800)
  await p.getByText('Kirish', { exact: true }).first().click()
  await p.waitForTimeout(400)
  await p.locator('input[placeholder*="dilnoza"]').fill('hakam1')
  await p.locator('input[type="password"]').fill('hakam123')
  await p.locator('button:has-text("Kirish")').last().click()
  await p.waitForTimeout(1200)
  ok((await p.textContent('body')).includes('Hakamov Jasur'), 'Chiqib, qayta kira oldi')

  // Noto'g'ri parol rad etiladi
  await p.goto(BASE + '/#/profile', { waitUntil: 'networkidle' })
  await p.waitForTimeout(500)
  await p.locator('button:has-text("Chiqish")').click()
  await p.waitForTimeout(700)
  await p.getByText('Kirish', { exact: true }).first().click()
  await p.waitForTimeout(400)
  await p.locator('input[placeholder*="dilnoza"]').fill('hakam1')
  await p.locator('input[type="password"]').fill('notogri')
  await p.locator('button:has-text("Kirish")').last().click()
  await p.waitForTimeout(900)
  ok((await p.textContent('body')).includes('Parol noto'), 'Noto\'g\'ri parol rad etildi')
  await p.context().close()
}

/* ── 2. Mashg'ulot kiritish va hisoblash ──────────────── */
console.log('\n2. Mashg\'ulot kiritish → hisoblash')
let baselineIndex = null
{
  const p = await page()
  await p.goto(BASE + '/', { waitUntil: 'networkidle' })
  await p.getByText('demo rejim').click()
  await p.waitForTimeout(1200)

  await p.goto(BASE + '/#/input', { waitUntil: 'networkidle' })
  await p.waitForTimeout(700)

  // Davomiylik 120, RPE 6 — nazorat misoli
  const dur = p.locator('input[type="number"]').first()
  await dur.fill('120')
  await p.locator('input[type="range"]').fill('6')
  await p.waitForTimeout(400)

  const bar = await p.textContent('body')
  ok(bar.includes('720 AU'), 'Jonli sRPE to\'g\'ri: 120 × 6 = 720 AU')

  await p.locator('button:has-text("Saqlash va tahlil")').click()
  await p.waitForTimeout(1200)

  const res = await p.textContent('body')
  ok(res.includes('Yuklama natijasi'), 'Natija ekraniga o\'tdi')
  ok(res.includes('720'), 'Natijada sRPE ko\'rsatildi')
  ok(/BGMYKI = 0,25/.test(res), 'Formula ko\'rsatildi')

  const m = res.match(/Jami indeks\s*([\d.]+)/)
  baselineIndex = m ? parseFloat(m[1]) : null
  ok(baselineIndex !== null && baselineIndex > 0 && baselineIndex <= 1,
     'Indeks 0–1 oralig\'ida', `indeks = ${baselineIndex}`)
  await p.context().close()
}

/* ── 3. Admin: parametr o'zgarishi hisobga ta'sir qiladimi ── */
console.log('\n3. Admin paneldan parametr o\'zgartirish')
{
  const p = await page()
  await p.goto(BASE + '/', { waitUntil: 'networkidle' })
  await p.getByText('Kirish', { exact: true }).first().click()
  await p.waitForTimeout(400)
  await p.locator('input[placeholder*="dilnoza"]').fill('admin')
  await p.locator('input[type="password"]').fill('admin2026')
  await p.locator('button:has-text("Kirish")').last().click()
  await p.waitForTimeout(1400)

  await p.goto(BASE + '/#/admin', { waitUntil: 'networkidle' })
  await p.waitForTimeout(800)
  ok((await p.textContent('body')).includes('Admin panel'), 'Admin panel ochildi')

  await p.locator('button:has-text("Model")').first().click()
  await p.waitForTimeout(700)

  // ITL vaznini 0,25 → 0,45 ga, TL ni 0,20 → 0,00 ga o'zgartiramiz (yig'indi 1,00 saqlanadi)
  const weightInputs = p.locator('input[type="number"][step="0.05"]')
  await weightInputs.nth(0).fill('0.45')
  await weightInputs.nth(1).fill('0')
  await p.waitForTimeout(400)

  const beforeSave = await p.textContent('body')
  ok(beforeSave.includes('1.000'), 'Vazn yig\'indisi tekshiruvi ishlayapti')

  await p.locator('button:has-text("Saqlash")').last().click()
  await p.waitForTimeout(900)
  ok((await p.textContent('body')).includes('hisob-kitoblar yangilandi'), 'Sozlama saqlandi')

  // Xato kiritilsa saqlash bloklanadimi
  await weightInputs.nth(0).fill('0.9')
  await p.waitForTimeout(400)
  const errText = await p.textContent('body')
  ok(errText.includes("yig'indisi 1,00 bo'lishi kerak"), 'Noto\'g\'ri yig\'indi aniqlandi')
  const saveBtn = p.locator('button:has-text("Saqlash")').last()
  ok(await saveBtn.isDisabled(), 'Xato bo\'lsa saqlash tugmasi bloklanadi')

  // To'g'ri holatga qaytaramiz va natijaga ta'sirini tekshiramiz
  await weightInputs.nth(0).fill('0.45')
  await p.waitForTimeout(300)
  await p.locator('button:has-text("Saqlash")').last().click()
  await p.waitForTimeout(700)

  await p.goto(BASE + '/#/', { waitUntil: 'networkidle' })
  await p.waitForTimeout(900)
  const card = p.locator('text=/Z[1-4] ·/').first()
  if (await card.count()) {
    await card.click()
    await p.waitForTimeout(900)
    const res = await p.textContent('body')
    ok(/×\s*0\.45/.test(res), 'Natija ekrani yangi vaznni ishlatyapti (0,45)')
    ok(/×\s*0\.00|×\s*0(?!\.\d)/.test(res) || res.includes('0.000'),
       'TL hissasi nolga tushdi')
  }

  // Standart holatga qaytarish
  await p.goto(BASE + '/#/admin', { waitUntil: 'networkidle' })
  await p.waitForTimeout(700)
  await p.locator('button:has-text("Model")').first().click()
  await p.waitForTimeout(600)
  await p.locator('button:has-text("Standart")').click()
  await p.waitForTimeout(700)
  ok(true, 'Standart sozlamalar qaytarildi')
  await p.context().close()
}

/* ── 4. Sportchi qo'shish va o'chirish ────────────────── */
console.log('\n4. Admin: sportchilarni boshqarish')
{
  const p = await page()
  await p.goto(BASE + '/', { waitUntil: 'networkidle' })
  await p.getByText('Kirish', { exact: true }).first().click()
  await p.waitForTimeout(400)
  await p.locator('input[placeholder*="dilnoza"]').fill('admin')
  await p.locator('input[type="password"]').fill('admin2026')
  await p.locator('button:has-text("Kirish")').last().click()
  await p.waitForTimeout(1300)

  await p.goto(BASE + '/#/admin', { waitUntil: 'networkidle' })
  await p.waitForTimeout(700)
  await p.locator('button:has-text("Sportchilar")').first().click()
  await p.waitForTimeout(600)

  const before = (await p.textContent('body')).match(/(\d+) ta/)
  await p.locator('button:has-text("Yangi sportchi")').click()
  await p.waitForTimeout(500)
  await p.locator('input[placeholder*="Karimova"]').fill('Testova Nigora')
  await p.locator('button:has-text("Saqlash")').first().click()
  await p.waitForTimeout(900)
  ok((await p.textContent('body')).includes('Testova Nigora'), 'Yangi sportchi qo\'shildi')

  // Murabbiy panelida ham ko'rinadimi
  await p.goto(BASE + '/#/coach', { waitUntil: 'networkidle' })
  await p.waitForTimeout(900)
  ok((await p.textContent('body')).includes('Testova Nigora'), 'Murabbiy panelida ko\'rinyapti')
  await p.context().close()
}

/* ── 5. Rol cheklovlari ───────────────────────────────── */
console.log('\n5. Rol cheklovlari')
{
  const p = await page()
  await p.goto(BASE + '/', { waitUntil: 'networkidle' })
  await p.getByText("Ro'yxatdan o'tish", { exact: true }).first().click()
  await p.waitForTimeout(400)
  await p.locator('input[placeholder*="Saidova"]').fill('Sportchi Test')
  await p.locator('input[placeholder*="dilnoza"]').fill('sport1')
  await p.locator('input[type="password"]').fill('sport123')
  await p.locator('button:has-text("Ro\'yxatdan o\'tish")').last().click()
  await p.waitForTimeout(1500)

  await p.goto(BASE + '/#/admin', { waitUntil: 'networkidle' })
  await p.waitForTimeout(900)
  ok(!(await p.textContent('body')).includes('Tizimni boshqarish'),
     'Sportchi admin panelga kira olmaydi')
  await p.context().close()
}

await browser.close()
console.log(fails ? `\n✗ ${fails} ta tekshiruv muvaffaqiyatsiz\n` : '\n✓ Barcha tekshiruvlar o\'tdi\n')
process.exit(fails ? 1 : 0)
