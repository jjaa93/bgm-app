import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter, MemoryRouter } from 'react-router-dom'
import App from './App'
import { StoreProvider } from './store'
import { setupNative } from './lib/native'
import './index.css'

setupNative()

// Oddiy sharoitda HashRouter (server sozlamasi talab qilinmaydi).
// Iframe ichida (masalan, ko'rib chiqish havolasida) MemoryRouter.
const embedded = (() => {
  try { return window.self !== window.top } catch { return true }
})()
const Router = embedded ? MemoryRouter : HashRouter

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <StoreProvider>
      <Router>
        <App />
      </Router>
    </StoreProvider>
  </React.StrictMode>,
)

// Service worker — internetsiz ishlash uchun (faqat veb versiyada)
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {})
  })
}
