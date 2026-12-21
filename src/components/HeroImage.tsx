import { useState } from 'react'
import GymnastArt from './GymnastArt'

/**
 * Kirish ekranidagi asosiy tasvir — shaffof fonli, ko'k gradientga singib turadi.
 *
 * Surat `public/gimnastka.webp` faylida (foni ajratilgan PNG/WebP).
 * Fayl ochilmasa — chizma tasvirga qaytiladi, ya'ni ekran hech qachon bo'sh qolmaydi.
 *
 * Yangi surat tayyorlash:  python3 scripts/make-hero.py <manba-surat>
 */
export default function HeroImage({ className = '' }: { className?: string }) {
  const [failed, setFailed] = useState(false)

  // SVG uchun preserveAspectRatio object-contain bilan bir xil ishlaydi
  if (failed) return <GymnastArt className={className} />

  return (
    <img
      src="./gimnastka.webp"
      alt="Badiiy gimnastika"
      onError={() => setFailed(true)}
      className={`object-contain drop-shadow-2xl select-none pointer-events-none ${className}`}
      draggable={false}
    />
  )
}
