# Badiiy gimnastika mashg‘ulot yuklamasini optimallashtirish monitoringini amalga oshiruvchi mobil ilova

## Foydalanish qo‘llanmasi

Guvohnoma № DGU 71337 · O‘zbekiston Respublikasi Adliya vazirligi · 04.12.2026 y.

Bu hujjat loyiha egasi uchun. Dasturlash bilishni talab qilmaydi.

---

## 1. Ilova nima qiladi

Badiiy gimnastikachining mashg‘ulot ma‘lumotini olib, uni **hisoblab**, **baholab**
va **keyingi mashg‘ulot uchun tavsiya berib** qaytaradi.

Ilova quyidagi guruh rejimiga sozlangan:

| Parametr | Qiymat |
|---|---|
| Sportchilar yoshi | 10–12 |
| Mashg‘ulot kunlari | Dushanba, seshanba, payshanba, juma |
| Dam olish | Chorshanba, shanba, yakshanba |
| Bitta mashg‘ulot | 1 soat 35 daqiqa |

Bu qiymatlarni Admin panel → Model bo‘limidan o‘zgartirish mumkin.

Murabbiy kiritadi: mashg'ulot davomiyligi, RPE (zo'riqish bahosi), puls,
tiklanish, uyqu, charchoq, texnik xatolar soni.

Ilova chiqaradi:
- **sRPE** — ichki yuklama (davomiylik × RPE)
- **TL** — tashqi yuklama
- **BGMYKI** — kompleks yuklama indeksi, tarkibiy qismlarga ajratib ko'rsatiladi
- **Zona** — Z1 dan Z4 gacha, puls bilan solishtirib tekshiriladi
- **Tavsiya** — qaror algoritmining 5 qoidasidan qaysi biri ishlagani va nima qilish kerakligi

---

## 2. Ilovani qanday ochish

Ikki yo'l bor, ikkalasi bir xil ishlaydi:

| Yo'l | Kimga qulay |
|---|---|
| **Brauzerda** — havolani ochish kifoya | Hakamlar, komissiya, tez ko'rsatish uchun |
| **Android ilovasi (.apk)** | Telefonga o'rnatiladi, internetsiz ishlaydi |

Ikkalasining havolasi **yuklab olish sahifasida**: saytning manzilidan keyin
`/yuklab-olish.html` qo'shing. U yerda QR kod ham bor — hakamlar telefon
kamerasi bilan skanerlab, darhol ochishlari mumkin.

---

## 3. Tizimga kirish

Uch xil yo'l:

**a) Demo rejim** — eng tez. Kirish ekranidagi
«Hisobsiz ko'rish — demo rejim» tugmasi. Parol kerak emas, hamma narsa ochiq.
Hakamlarga shuni taklif qiling.

**b) Tayyor hisoblar:**

| Rol | Foydalanuvchi | Parol |
|---|---|---|
| Administrator | `admin` | `admin2026` |
| Murabbiy | `murabbiy` | `murabbiy2026` |

**c) O'zi ro'yxatdan o'tish** — «Ro'yxatdan o'tish» tugmasi.
Elektron pochta va tasdiqlash kerak emas, bir necha soniya oladi.

> **Muhim:** himoyadan oldin `admin` parolini o'zgartiring —
> Admin panel → Foydalanuvchilar → Parolni almashtirish.

---

## 4. Rollar

| Rol | Nima ko'radi |
|---|---|
| **Sportchi** | Faqat o'z profili, mashg'ulotlari, rejasi va monitoringi |
| **Murabbiy** | Yuqoridagilar + murabbiy paneli (butun guruh holati) |
| **Administrator** | Hammasi + admin panel |

---

## 5. Admin panel

Profil → Admin panel. To'rt bo'lim:

**Foydalanuvchilar** — kim ro'yxatdan o'tgan, rolini o'zgartirish,
parolni almashtirish, o'chirish.

**Sportchilar** — qo'shish, tahrirlash (yoshi, darajasi, haftalik me'yori), o'chirish.
Yangi sportchi qo'shganda «namunaviy ma'lumot» belgisini qoldirsangiz, unga
2 haftalik namunaviy tarix yaratiladi va diagrammalar darhol to'ladi.

**Model** — bu eng muhim bo'lim. Bu yerda modelning barcha koeffitsiyentlari
o'zgartiriladi: BGMYKI vaznlari, zona chegaralari, indeks talqini,
bazaviy yuklamalar, mezotsikl foizlari, haftalik taqsimot, mashg'ulot tarkibi,
qaror algoritmi koeffitsiyentlari.

O'zgartirib «Saqlash» bosilsa — **butun ilovadagi hisob-kitoblar darhol
yangi qiymatlar bo'yicha qayta bajariladi.** Xato kiritilsa (masalan vaznlar
yig'indisi 1,00 bo'lmasa) ilova ogohlantiradi va saqlashga yo'l qo'ymaydi.
«Standart» tugmasi boshlang'ich qiymatlarni qaytaradi.

**Statistika** — umumiy raqamlar, to'liq Excel hisoboti va JSON zaxira nusxa.

---

## 6. Himoya kuni uchun tavsiya etilgan ko'rsatish tartibi

Taxminan 4–5 daqiqa. Har bir qadam modelning bir bo'limini ko'rsatadi.

**1-qadam. Ilovani oching → «Demo rejim».**
«Tizim o'quv-mashq guruhidagi 8 ta gimnastikachi bilan ishlayapti.»
Bosh sahifada haftalik yuklama, RPE, puls, tiklanish va 7 kunlik diagramma
ko'rinadi. Diagramma ranglari yuklama zonalarini bildiradi.

**2-qadam. Pastdagi «+» tugmasi → mashg'ulot kiriting.**
Davomiylikni 120 daqiqa, RPE ni 6 qilib qo'ying. Pastda **jonli** holda
`720 AU = 120 × 6` chiqadi. «Saqlash va tahlil qilish».

**3-qadam. Natija ekrani — asosiy dalil.**
Bu yerda BGMYKI tarkibiy qismlarga ajratib ko'rsatiladi: har bir qism,
uning vazni va hissasi. Pastda qaror algoritmi qaysi qoida ishlaganini
va nima qilish kerakligini aytadi.

Agar RPE va puls bir-biriga mos kelmasa, ilova buni **o'zi aytadi** —
buni alohida ta'kidlang.

**4-qadam. Kalendar → haftalik reja.**
Haftasiga 4 ta mashg‘ulot, har biri 95 daqiqa; chorshanba, shanba va yakshanba —
dam olish. 3+1 mezotsikl, reja va bajarilgan yuklama nisbati. Oldingi mashg‘ulot
qarori keyingi hafta rejasiga avtomatik qo‘llanganini ko‘rsating.

**5-qadam. Monitoring.**
Indeks dinamikasi; yashil maydon — optimal oraliq. Pastda monitoring kartasi:
qaysi ko'rsatkich kunlik, qaysi biri haftalik va oylik kuzatiladi.

**6-qadam. Murabbiy paneli.**
Butun guruh bir ekranda. Kimdir «Xavf» yoki «Diqqat» holatida bo'lsa,
ilova sababini yozib beradi.

**7-qadam. Admin panel → Model.** (agar vaqt bo'lsa — eng kuchli dalil)
BGMYKI vaznlaridan birini o'zgartiring, saqlang va natija ekraniga qayting.
Hisob yangi koeffitsiyent bilan qayta bajarilganini ko'rsating.
«Model qotib qolgan emas — uni tadqiqot natijalariga qarab sozlash mumkin.»

**8-qadam. Hisobot → Excel yoki PDF.**
Fayl yuklab olinadi va ochiladi.

---

## 7. Hakamlar o'zlari sinab ko'rishi

Yuklab olish sahifasidagi QR kodni ko'rsating. Hakam telefoni bilan
skanerlaydi, ilova ochiladi, «Demo rejim» yoki «Ro'yxatdan o'tish» ni tanlaydi.

Har bir hakam o'z qurilmasida mustaqil ishlaydi — biri ikkinchisiga xalaqit
bermaydi.

---

## 8. Agar nimadir noto'g'ri ketsa

**Ilova ochilmayapti yoki oq ekran.** Sahifani yangilang (brauzerda sahifani
qayta yuklash). Yordam bermasa — telefondagi ilovani yopib qayta oching.

**Ma'lumot chalkashib ketdi.** Profil → «Tizimni boshlang'ich holatga
qaytarish». Hamma narsa boshlang'ich holatga qaytadi.

**Internet yo'q.** Android ilovasi internetsiz to'liq ishlaydi.
Brauzer versiyasi ham bir marta ochilgandan keyin internetsiz ishlaydi.

**Himoyadan oldin albatta:** Android ilovasini telefoningizga o'rnatib,
bir marta to'liq yurib chiqing. Internet bo'lmasa ham ishlashiga ishonch
hosil qiling — bu eng xavfsiz zaxira.

---

## 9. Ma'lumot qayerda saqlanadi

Standart holatda — **foydalanuvchining o'z qurilmasida**. Server kerak emas,
internet kerak emas, hech kim boshqa birovning ma'lumotini ko'rmaydi.

Agar markaziy baza kerak bo'lsa (admin barcha qurilmalardagi ro'yxatdan
o'tganlarni ko'rishi uchun), `config.js` fayliga Supabase kalitlarini
qo'yish kifoya — texnik qo'llanmada yozilgan. Baza ulanmasa yoki internet
uzilsa, ilova **o'zi lokal rejimga o'tadi** va ishlashda davom etadi.

---

## 10. Kirish ekranini almashtirish

Kirish ekrani bitta tayyor tasvirdan iborat — logotip, sarlavha va shior
o‘sha tasvirga joylashtirilgan. Uni almashtirish uchun yangi tasvirni
`public/kirish.webp` nomi bilan qo‘ying:

```bash
cd ~/bgm-app
cp ~/Downloads/yangi-tasvir.png public/kirish.webp
npm run build
git add -A && git commit -m "Kirish ekrani tasviri" && git push
```

Tasvir vertikal bo‘lsin (taxminan 1080×1560) va pastki qismi bo‘sh
qolsin — tugmalar shu joyga tushadi.

Tasvir ochilmasa, ilova zaxira ko‘rinishga o‘tadi: sarlavha matni va
foni ajratilgan gimnastikachi surati. Ya‘ni ekran hech qachon bo‘sh qolmaydi.

## 11. Zaxira nusxa

Admin panel → Statistika → «Zaxira nusxa (JSON)». Faylni saqlab qo'ying.
Shuningdek «To'liq hisobotni Excel'ga chiqarish» — barcha foydalanuvchilar,
sportchilar va mashg'ulotlar bitta faylda.
