# Badiiy gimnastika mashg‘ulot yuklamasini optimallashtirish monitoringini amalga oshiruvchi mobil ilova

O‘zbekiston Respublikasi Adliya vazirligi guvohnomasi **№ DGU 71337**
(Dasturiy mahsulotlar davlat reyestrida 04.12.2026 y. ro‘yxatdan o‘tkazilgan).

Huquq egalari va mualliflar: Raxmonova Mohinur Rasuljon qizi;
Xamidjonov Abdulaziz Usubjon o‘g‘li; Sobirova Laylo Baxromovna.

O‘quv-mashq guruhidagi badiiy gimnastikachilarning mashg‘ulot yuklamasini hisoblash,
zonalashtirish, monitoring qilish va qaror qabul qilish algoritmi asosida tuzatib borish
uchun mo‘ljallangan mobil ilova.

> `bgm-app` — bu repozitoriyning texnik nomi. Ekranda faqat yuqoridagi
> rasmiy nom ko‘rsatiladi.

## Guruh rejimi

| Parametr | Qiymat |
|---|---|
| Sportchilar yoshi | 10–12 |
| Mashg‘ulot kunlari | Dushanba, seshanba, payshanba, juma (haftasiga 4 kun) |
| Dam olish kunlari | Chorshanba, shanba, yakshanba |
| Bitta mashg‘ulot | 1 soat 35 daqiqa (95 daqiqa) |
| Haftalik bazaviy yuklama | 1 900–2 800 AU (darajaga qarab) |

Bu qiymatlarning barchasi admin panelning **Model** bo‘limidan o‘zgartiriladi.

Bitta kod bazasidan ikki mahsulot chiqadi:

- **Veb ilova (PWA)** — har qanday brauzerda ochiladi, telefon bosh ekraniga o'rnatiladi;
- **Android ilovasi (`.apk`)** — Capacitor orqali yig'iladi, internetsiz to'liq ishlaydi.

Imkoniyatlari: ro'yxatdan o'tish va uch rol (sportchi / murabbiy / administrator),
admin panel (foydalanuvchilar, sportchilar, **model parametrlari**, statistika),
Excel va PDF hisobotlar, ixtiyoriy markaziy baza.

Foydalanuvchi qo'llanmasi: [QOLLANMA.md](QOLLANMA.md) — dasturlash bilishni talab qilmaydi.

---

## 1. Tezkor boshlash

```bash
npm install          # bog'liqliklarni o'rnatish
npm run dev          # ishlab chiqish serveri → http://localhost:5173
npm run build        # ishlab chiqarish uchun yig'ish → dist/
npm run preview      # yig'ilgan versiyani ko'rish → http://localhost:4173
```

Talablar: **Node.js 20+**. Android APK uchun qo'shimcha: **JDK 21** va **Android SDK**.

---

## 2. Texnologiyalar

| Qatlam | Yechim | Sababi |
|---|---|---|
| Interfeys | React 18 + TypeScript | Tipli, xatosi kam kod |
| Yig'ish | Vite 5 | Tez build, kichik bundl |
| Dizayn | Tailwind CSS 3 | Mobil-birinchi, yagona uslub |
| Diagrammalar | Recharts | Indeks dinamikasi, zonalar taqsimoti |
| Saqlash | localStorage | Server kerak emas, internetsiz ishlaydi |
| Android | Capacitor 7 | O'sha koddan haqiqiy `.apk` |
| Eksport | SheetJS, jsPDF | Excel va PDF hisobotlar |

Server va ma'lumotlar bazasi **talab qilinmaydi** — barcha ma'lumot foydalanuvchi
qurilmasida saqlanadi. Bu himoya kunida internet uzilishidan himoya qiladi.

---

## 3. Loyiha tuzilmasi

```
src/
├─ lib/
│  ├─ types.ts      — ma'lumot turlari
│  ├─ model.ts      — HISOBLASH YADROSI (barcha formulalar shu yerda)
│  ├─ seed.ts       — demo ma'lumot generatori (8 sportchi × 4 hafta)
│  ├─ storage.ts    — localStorage qatlami
│  ├─ export.ts     — Excel / PDF eksport
│  └─ native.ts     — Android integratsiyasi
├─ settings.ts   — MODEL PARAMETRLARI (admin paneldan sozlanadi)
│  ├─ auth.ts       — foydalanuvchilar, rollar, PBKDF2 parol xeshlash
│  └─ cloud.ts      — ixtiyoriy Supabase qatlami (lokal zaxira bilan)
├─ components/      — qayta ishlatiladigan UI elementlar
├─ screens/         — 11 ta ekran
├─ store.tsx        — global holat (React Context)
└─ App.tsx          — marshrutlash va pastki navigatsiya

scripts/
├─ check-model.ts   — formulalarni tekshirish skripti
├─ make-hero.py     — kirish ekrani surati uchun fonni ajratish
├─ e2e.mjs          — himoya kuni yo'li bo'yicha avtomatik sinov (20 ta tekshiruv)
└─ shots.mjs        — ekran rasmlarini avtomatik olish
```

### Avtomatik sinov

```bash
npm run build
npx vite preview --port 4173 &
node scripts/e2e.mjs
```

Sinov quyidagilarni tekshiradi: ro'yxatdan o'tish va qayta kirish, noto'g'ri
parolning rad etilishi, sRPE hisobining to'g'riligi, admin paneldagi parametr
o'zgarishi hisob-kitobga ta'sir qilishi, noto'g'ri sozlamaning bloklanishi,
sportchi qo'shish va rol cheklovlari.

### Formulalarni tekshirish

```bash
npx esbuild scripts/check-model.ts --bundle --platform=node --format=esm \
  --outfile=/tmp/check.mjs && node /tmp/check.mjs
```

Skript sRPE, TL, BGMYKI qiymatlarini nazorat misolida tekshiradi, vazn
koeffitsiyentlari yig'indisi 1,00 ga tengligini, indeks 0–1 oralig'idan
chiqmasligini va qaror algoritmining beshala qoidasi ishga tushishini tasdiqlaydi.

---

## 4. Modelning matematik apparati

Barcha formulalar `src/lib/model.ts` faylida, izohlari bilan.

### 4.1. Ichki yuklama (sRPE, Foster usuli)

```
sRPE = Davomiylik (daq) × RPE (au)
```

### 4.2. Tashqi yuklama

```
TL = Davomiylik (daq) × intensivlik koeffitsiyenti (1–5)
```

### 4.3. Kompleks yuklama indeksi (BGMYKI)

```
BGMYKI = 0,25·ITL + 0,20·TL + 0,20·TJ + 0,15·JY + 0,20·TT
```

| Belgi | Ma'nosi | Vazni | Normallashtirish |
|---|---|---|---|
| ITL | ichki trening yuklamasi | 0,25 | sRPE / individual mos yozuvlar |
| TL | tashqi yuklama | 0,20 | intensivlik koeffitsiyenti / 5 |
| TJ | tiklanish darajasi | 0,20 | (5 − tiklanish balli) / 4 |
| JY | jismoniy yuklama | 0,15 | (ball − 1) / 4 |
| TT | texnik yuklama | 0,20 | (ball − 1) / 4 |

Vazn koeffitsiyentlari yig'indisi **1,00** ga teng, har bir tarkibiy qism
0–1 oralig'iga keltiriladi — demak BGMYKI ham **0–1** oralig'ida bo'ladi.

**Talqin:** 0–0,30 past · 0,30–0,50 me'yoriy · 0,50–0,75 optimal ·
0,75–0,88 yuqori · 0,88–1,00 haddan tashqari.

### 4.4. Yuklama zonalari

| Zona | Nomi | RPE | %HRmax | Maqsad |
|---|---|---|---|---|
| Z1 | Tiklovchi | 1–3 | 50–60 | Tiklanish, moslashuv |
| Z2 | Rivojlantiruvchi | 4–5 | 60–75 | Umumiy va maxsus tayyorgarlik |
| Z3 | Yuqori | 6–7 | 75–90 | Kombinatsiya, chidamlilik |
| Z4 | Maksimalga yaqin | 8–10 | 90–95 | Musobaqa modeli |

HRmax = 220 − yosh. Zona RPE bo'yicha aniqlanadi, puls bo'yicha zona
ikkilamchi tekshiruv sifatida ko'rsatiladi — ikkisi mos kelmasa ilova ogohlantiradi.

### 4.5. Qaror qabul qilish algoritmi

Qoidalar **xavf darajasi bo'yicha** tekshiriladi (5 → 4 → 3 → 2 → 1), shuning
uchun sog'liqqa oid belgi boshqa barcha shartlardan ustun turadi.

| № | Agar | Unda | Koeffitsiyent |
|---|---|---|---|
| 1 | RPE ≤ 5 + tiklanish yaxshi + texnik sifat yaxshi | Yuklama 5–10% oshiriladi | 1,075 |
| 2 | RPE 6–7 + tiklanish o'rtacha | Yuklama saqlanadi | 1,00 |
| 3 | RPE ≥ 8 + tiklanish pasaygan | Yuklama 10–20% kamaytiriladi | 0,85 |
| 4 | RPE ≥ 8 + texnik xatolar ko'paygan | Jismoniy yuklama kamaytiriladi | 0,80 |
| 5 | Tiklanish past + og'riq/charchoq belgisi | Yuqori intensiv yuklama berilmaydi, shifokor bahosi | 0,60 |

Olingan koeffitsiyent keyingi haftalik rejaga avtomatik qo'llanadi — modeldagi
**korreksiya** bosqichi shunday amalga oshiriladi.

### 4.6. Mezotsikl (3+1 modeli) va mikrotsikl

Haftalar: 90% → 100% → 105–110% → 70–80%. Bazaviy haftalik yuklama sportchining
darajasiga bog‘liq (3-daraja 1 900 AU … SU 2 800 AU).

Haftalik taqsimot: Du 22% · Se 26% · Pa 22% · Ju 30%.
Chorshanba, shanba va yakshanba — dam olish kunlari.

Davomiylik qat‘iy (95 daqiqa) bo‘lgani uchun kunlar o‘rtasidagi yuklama farqi
RPE orqali beriladi: `sRPE = 95 × RPE`.

---

## 5. Ekranlar

| № | Ekran | Vazifasi |
|---|---|---|
| 1 | Kirish | Rol tanlash, demo rejim |
| 2 | Sportchi profili | Haftalik yuklama, RPE, puls, tiklanish, 7 kunlik diagramma |
| 3 | Mashg'ulot kiritish | 12 ta ko'rsatkich, jonli sRPE va indeks hisobi |
| 4 | Yuklama natijasi | AU, BGMYKI tarkibi, zona, qaror va tavsiyalar |
| 5 | Haftalik reja | Mikrotsikl, reja/bajarilgan nisbati, mashg'ulot tarkibi |
| 6 | Monitoring | Indeks dinamikasi, ko'rsatkichlar, monitoring kartasi |
| 7 | Murabbiy paneli | Guruh holati, taqqoslash diagrammasi, tavsiyalar |
| 8 | Hisobot | Davr tanlash, samaradorlik, Excel/PDF eksport |
| 9 | Profil | Sportchi almashtirish, sozlamalar |
| 10 | Model | Maqsad, formulalar, zonalar, algoritm, kutilayotgan natijalar |
| 11 | Admin panel | Foydalanuvchilar, sportchilar (CRUD), model parametrlari, statistika |

Ulardan tashqari: `yuklab-olish.html` — hakamlar uchun QR kodli kirish sahifasi.

---

## 6. Joylashtirish (bepul, bitta GitHub hisobi bilan)

### Tavsiya etiladigan yo'l — GitHub Pages + Actions

Bitta `git push` bilan **sayt ham, APK ham** avtomatik tayyorlanadi.

1. GitHub da yangi repozitoriy yarating va kodni yuklang:

   ```bash
   git init && git add -A && git commit -m "BGM-Yuklama"
   git branch -M main
   git remote add origin https://github.com/FOYDALANUVCHI/bgm-yuklama.git
   git push -u origin main
   ```

2. GitHub da: **Settings → Pages → Source = "GitHub Actions"**.

3. **Actions** bo'limida ish avtomatik boshlanadi (taxminan 5–7 daqiqa).
   Tugagach sayt manzili chiqadi:

   ```
   https://FOYDALANUVCHI.github.io/bgm-yuklama/
   https://FOYDALANUVCHI.github.io/bgm-yuklama/yuklab-olish.html
   ```

APK ham o'sha saytga qo'shiladi, shuning uchun yuklab olish tugmasi darhol ishlaydi.
Konfiguratsiya: `.github/workflows/deploy.yml`.

### Muqobil — Vercel yoki Netlify

```bash
npm i -g vercel && vercel --prod
# yoki
npm i -g netlify-cli && netlify deploy --prod --dir=dist
```

Framework **Vite**, build `npm run build`, output `dist`.

> Ilova `HashRouter` dan foydalanadi — hech qanday server qayta yo'naltirish
> qoidasi (`_redirects`, `vercel.json`) **kerak emas**.

### Markaziy baza (ixtiyoriy)

Ilova busiz ham to'liq ishlaydi. Agar admin barcha qurilmalardagi ro'yxatdan
o'tganlarni ko'rishi kerak bo'lsa:

1. [supabase.com](https://supabase.com) ga **GitHub hisobi bilan** kiring
   (yangi parol yaratish shart emas) va bepul loyiha oching.
2. **SQL Editor** da `supabase-schema.sql` faylini bir marta ishga tushiring.
3. **Settings → API** dan `Project URL` va `anon public` kalitini oling.
4. Ularni `public/config.js` fayliga qo'ying va qayta push qiling.

Agar baza javob bermasa yoki internet uzilsa, ilova **avtomatik lokal rejimga
o'tadi** va ishlashda davom etadi — himoya buzilmaydi.

## 7. Android APK yig'ish

### Variant A — noutbukda (Ubuntu)

1. **JDK 21** va **Android Studio** o'rnating:

   ```bash
   sudo apt install -y openjdk-21-jdk
   sudo snap install android-studio --classic
   ```

   Android Studio ni bir marta ishga tushiring va SDK yuklanishini kuting
   (Android SDK Platform 35 + Build-Tools).

2. Muhit o'zgaruvchilarini `~/.bashrc` ga qo'shing:

   ```bash
   export ANDROID_HOME=$HOME/Android/Sdk
   export PATH=$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin
   ```

3. APK yig'ing:

   ```bash
   npm run apk
   ```

   Natija: `android/app/build/outputs/apk/debug/app-debug.apk`

4. Telefonga o'tkazing (USB orqali):

   ```bash
   adb install -r android/app/build/outputs/apk/debug/app-debug.apk
   ```

   Yoki `.apk` faylni telefonga nusxalab, "Noma'lum manbalardan o'rnatish"ga
   ruxsat berib o'rnating.

Android Studio da ochish: `npm run cap:open`.

### Variant B — GitHub Actions (noutbukka hech narsa o'rnatmasdan)

Loyihani GitHub ga yuklang, so'ng **Actions → "APK yig'ish" → Run workflow**.
Ish tugagach, o'sha sahifaning **Artifacts** bo'limidan `bgm-yuklama-debug-apk`
arxivini yuklab oling. Konfiguratsiya: `.github/workflows/android.yml`.

### Imzolangan release APK (ixtiyoriy)

```bash
keytool -genkey -v -keystore bgm.keystore -alias bgm \
  -keyalg RSA -keysize 2048 -validity 10000
cd android && ./gradlew assembleRelease
```

Himoya uchun **debug APK yetarli** — u ham telefonda to'liq ishlaydi.

---

## 8. Kirish ekranidagi suratni almashtirish

Kirish ekrani uch qatlamdan iborat va ularning har biri alohida:

1. **Logotip, dastur nomi va shior** — HTML matni (`src/screens/Login.tsx`),
   matnlar `src/lib/brand.ts` faylida
2. **Gimnastikachi surati** — `public/gimnastka.webp`, foni shaffof
3. **Tugmalar** — HTML

Surat o‘z maydoniga `object-contain` bilan sig‘diriladi, shuning uchun
ekran qanday o‘lchamda bo‘lmasin **matn bilan hech qachon kesishmaydi**:
joy torayganda surat kichrayadi.

Almashtirish — foni shaffof PNG yoki WebP tayyor bo‘lsa:

```bash
cp yangi-surat.webp public/gimnastka.webp
npm run build
git add -A && git commit -m "Kirish ekrani surati" && git push
```

Oddiy (fonli) suratdan shaffof variant tayyorlash uchun skript bor:

```bash
python3 scripts/make-hero.py ~/Downloads/yangi-surat.jpg
```

U gimnastikachini fondan ajratadi, lentani rang bo‘yicha qo‘shadi va
`public/gimnastka.webp` faylini yozadi. Boshqa suratda natija yetarli
chiqmasa, skript boshidagi `CROP` va `RECT` qiymatlarini moslash kerak.

Surat ochilmasa, ilova o‘rnatilgan chizma tasvirga qaytadi — kirish ekrani
hech qachon bo‘sh qolmaydi.

> Suratda boshqa shaxs bo‘lsa, undan (voyaga yetmagan bo‘lsa —
> ota-onasidan) yozma rozilik olinishi kerak. Litsenziyalangan stock surat
> yoki sun‘iy intellekt yaratgan tasvir ham mos keladi.

## 9. Ma'lumotlar

Ilova birinchi ochilganda **8 ta sportchi** va ularning **4 haftalik mezotsikl**
bo'yicha mashg'ulot tarixi avtomatik yaratiladi. Generator determinlashtirilgan,
shuning uchun ma'lumot har safar bir xil bo'ladi — taqdimot uchun qulay.

Profil → "Demo ma'lumotlarni tiklash" tugmasi boshlang'ich holatga qaytaradi.

Ma'lumotni boshqa qurilmaga ko'chirish uchun Hisobot ekranidan Excel eksport qiling.

---

## 10. Litsenziya va mualliflik

Dastur O‘zbekiston Respublikasining "Elektron hisoblash mashinalari uchun yaratilgan
dasturlar va ma‘lumotlar bazalarining huquqiy himoyasi to‘g‘risida"gi Qonuniga asosan
ro‘yxatdan o‘tkazilgan: guvohnoma № DGU 71337, 04.12.2026 y.

Huquq egalari: Raxmonova Mohinur Rasuljon qizi; Xamidjonov Abdulaziz Usubjon o‘g‘li;
Sobirova Laylo Baxromovna.
