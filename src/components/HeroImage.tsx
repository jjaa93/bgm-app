import { useState } from 'react'
import GymnastArt from './GymnastArt'

/**
 * Kirish ekranidagi asosiy tasvir.
 *
 * Agar `public/gimnastka.jpg` fayli mavjud bo'lsa — o'sha surat ko'rsatiladi.
 * Fayl qo'yilmagan yoki ochilmasa — chizma tasvirga qaytiladi.
 * Shu tufayli suratni almashtirish uchun bitta fayl qo'yish kifoya,
 * kodga tegish shart emas.
 *
 * Tavsiya etiladigan surat: vertikal (4:5 nisbat, masalan 900×1125), JPG, 500 KB gacha.
 */
export default function HeroImage({ className = '' }: { className?: string }) {
  const [failed, setFailed] = useState(false)

  if (failed) return <GymnastArt className={className} />

  return (
    <img
      src="./gimnastka.jpg"
      alt="Badiiy gimnastika"
      onError={() => setFailed(true)}
      className={`object-contain rounded-3xl shadow-2xl ring-1 ring-white/25 ${className}`}
    />
  )
}
