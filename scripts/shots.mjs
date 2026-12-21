import { chromium } from 'playwright'
import { mkdirSync } from 'fs'

const BASE = process.env.BASE || 'http://localhost:4173'
const OUT = 'shots'
mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch()
const errors = []

async function newPage() {
  const ctx = await browser.newContext({
    viewport: { width: 420, height: 900 },
    deviceScaleFactor: 2,
    locale: 'uz-UZ',
    timezoneId: 'Asia/Tashkent',
  })
  const p = await ctx.newPage()
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  p.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message))
  return p
}

const shot = async (p, name, full = true) => {
  await p.waitForTimeout(1100)
  await p.screenshot({ path: `${OUT}/${name}.png`, fullPage: full })
  console.log('✓', name)
}

/* ── 1. Yuklab olish sahifasi ─────────────────────────── */
{
  const p = await newPage()
  await p.goto(BASE + '/yuklab-olish.html', { waitUntil: 'networkidle' })
  await shot(p, '00-yuklab-olish')
  await p.context().close()
}

/* ── 2. Hakam yo'li: kirish → ro'yxatdan o'tish ───────── */
{
  const p = await newPage()
  await p.goto(BASE + '/', { waitUntil: 'networkidle' })
  await shot(p, '01-kirish', false)

  await p.getByText("Ro'yxatdan o'tish", { exact: true }).first().click()
  await p.waitForTimeout(500)
  await p.locator('input[placeholder*="Saidova"]').fill('Hakamov Jasur')
  await p.locator('input[placeholder*="dilnoza"]').fill('hakam1')
  await p.locator('input[type="password"]').fill('hakam123')
  await shot(p, '02-royxatdan-otish')

  await p.locator('button:has-text("Ro\'yxatdan o\'tish")').last().click()
  await p.waitForTimeout(1800)
  await shot(p, '03-yangi-sportchi-bosh')
  await p.context().close()
}

/* ── 3. Admin yo'li ───────────────────────────────────── */
{
  const p = await newPage()
  await p.goto(BASE + '/', { waitUntil: 'networkidle' })
  await p.waitForTimeout(900)
  await p.getByText('Kirish', { exact: true }).first().click()
  await p.waitForTimeout(500)
  await p.locator('input[placeholder*="dilnoza"]').fill('admin')
  await p.locator('input[type="password"]').fill('admin2026')
  await p.locator('button:has-text("Kirish")').last().click()
  await p.waitForTimeout(1600)
  await shot(p, '04-admin-bosh')

  // Admin panel bo'limlari
  for (const [tab, name] of [
    ["Foydalanuvchilar", '05-admin-foydalanuvchilar'],
    ['Sportchilar', '06-admin-sportchilar'],
    ['Model', '07-admin-model'],
    ['Statistika', '08-admin-statistika'],
  ]) {
    if (name.endsWith('foydalanuvchilar')) {
      await p.goto(BASE + '/#/admin', { waitUntil: 'networkidle' })
      await p.waitForTimeout(900)
    } else {
      await p.locator(`button:has-text("${tab}")`).first().click()
      await p.waitForTimeout(700)
    }
    await shot(p, name)
  }

  // Demo rejim ekranlari
  await p.goto(BASE + '/#/coach', { waitUntil: 'networkidle' }); await shot(p, '09-murabbiy')
  await p.goto(BASE + '/#/profile', { waitUntil: 'networkidle' }); await shot(p, '10-profil')
  await p.context().close()
}

await browser.close()
console.log(errors.length ? '\nKONSOL XATOLARI:\n' + errors.join('\n') : '\nKonsol xatolari yo\'q.')
