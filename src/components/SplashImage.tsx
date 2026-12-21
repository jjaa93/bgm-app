import { useState } from 'react'
import { Shield } from 'lucide-react'
import HeroImage from './HeroImage'
import { APP_NAME } from '../lib/brand'

/**
 * Kirish ekranining tayyor tasviri (logotip, sarlavha va shior
 * tasvirning o'ziga joylashtirilgan): `public/kirish.webp`.
 *
 * Tasvir 1080×1560 — pastki bo'sh qismi qirqilgan, tugmalar uning ostiga
 * joylashadi. Pastki rangi #1D2C88, sahifa foni bilan bir xil, shuning uchun
 * chegara ko'rinmaydi. Past ekranlarda tasvir balandligi cheklanadi va
 * yon tomonlarda qoladigan bo'sh joy ham o'sha ko'k rangda bo'ladi.
 *
 * Fayl ochilmasa — matn va chizma tasvirdan iborat zaxira ko'rinish
 * chiqadi, ya'ni ekran hech qachon bo'sh qolmaydi.
 */
export default function SplashImage() {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <>
        <div className="px-5 pt-7 shrink-0">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 grid place-items-center backdrop-blur shrink-0 mt-0.5">
              <Shield size={19} />
            </div>
            <h1 className="text-[16px] font-bold leading-snug">{APP_NAME}</h1>
          </div>
        </div>
        <div className="shrink-0 grid place-items-center px-4 py-2">
          <HeroImage className="max-h-[41vh] max-w-[330px] w-auto h-auto" />
        </div>
        <p className="text-center text-brand-100 text-sm font-medium px-6">
          Sog'lom sportchi — yuksak natija
        </p>
      </>
    )
  }

  return (
    // O'ram foni tasvirning o'z gradientidan olingan: past ekranlarda
    // tasvir kichrayganda yon tomonlarda hosil bo'ladigan joy bilinmaydi.
    <div
      className="w-full shrink-0 flex justify-center"
      style={{ background: 'linear-gradient(180deg, #2442E7 0%, #213DE0 25%, #1D35D7 55%, #1D31B7 85%, #1D2EA6 100%)' }}
    >
      <img
        src="./kirish.webp"
        alt="Badiiy gimnastika mashg'ulot yuklamasini optimallashtirish monitoringini amalga oshiruvchi mobil ilova — Sog'lom sportchi, yuksak natija"
        onError={() => setFailed(true)}
        className="block w-full h-auto select-none pointer-events-none
                   max-h-[calc(100vh-235px)] object-contain"
        draggable={false}
      />
    </div>
  )
}
