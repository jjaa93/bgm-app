/* ───────────────────────────────────────────────────────────────
   BULUT SOZLAMASI — IXTIYORIY

   Ilova bu fayl bo'sh bo'lsa ham to'liq ishlaydi (lokal rejim):
   ro'yxatdan o'tish, admin panel, barcha hisob-kitoblar joyida.

   Markaziy baza kerak bo'lsa (admin barcha qurilmalardagi
   foydalanuvchilarni ko'rishi uchun):

   1. supabase.com saytiga GitHub hisobi bilan kiring
   2. Yangi loyiha yarating
   3. SQL Editor da `supabase-schema.sql` faylini bir marta ishga tushiring
   4. Settings → API dan ikki qiymatni nusxalab, quyiga qo'ying
   5. Faylni saqlang va saytni qayta joylashtiring

   Bu kalit "anon" (ommaviy) kalit — brauzerda ko'rinishi normal holat.
   ─────────────────────────────────────────────────────────────── */

window.__BGM_CONFIG__ = {
  supabaseUrl: '',
  supabaseAnonKey: '',

  /* APK fayl manzili.
     Standart: shu saytdagi bgm-yuklama.apk fayli.
     GitHub Releases ishlatsangiz, to'liq havolani shu yerga qo'ying, masalan:
     apkUrl: 'https://github.com/FOYDALANUVCHI/bgm-yuklama/releases/latest/download/bgm-yuklama.apk' */
  apkUrl: '',
}
