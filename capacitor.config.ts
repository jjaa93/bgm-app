import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'uz.sport.bgmyuklama',
  appName: 'Badiiy gimnastika mashg‘ulot yuklamasini optimallashtirish monitoringini amalga oshiruvchi mobil ilova',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#1d33d4',
      overlaysWebView: false,
    },
  },
}

export default config
