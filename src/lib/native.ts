/**
 * Android (Capacitor) muhiti bilan integratsiya.
 * Veb-brauzerda bu funksiyalar jim o'tkazib yuboriladi.
 */

const isNative = () =>
  typeof window !== 'undefined' &&
  !!(window as any).Capacitor?.isNativePlatform?.()

export async function setupNative() {
  if (!isNative()) return

  // Holat qatori rangi
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar')
    await StatusBar.setStyle({ style: Style.Dark })
    await StatusBar.setBackgroundColor({ color: '#be185d' })
    await StatusBar.setOverlaysWebView({ overlay: false })
  } catch {
    /* plagin mavjud bo'lmasa — e'tiborsiz qoldiriladi */
  }

  // Apparat "orqaga" tugmasi: tarixda orqaga qaytadi,
  // bosh sahifada esa ilovani yopadi
  try {
    const { App } = await import('@capacitor/app')
    App.addListener('backButton', ({ canGoBack }) => {
      const onRoot = location.hash === '' || location.hash === '#/' || location.hash === '#'
      if (onRoot || !canGoBack) App.exitApp()
      else history.back()
    })
  } catch {
    /* e'tiborsiz */
  }
}
