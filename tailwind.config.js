/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef4ff',
          100: '#dbe6ff',
          200: '#bfd3ff',
          300: '#93b4ff',
          400: '#608bff',
          500: '#3b63f6',
          600: '#2543e8',
          700: '#1d33d4',
          800: '#1e2ead',
          900: '#1d2c88',
          950: '#141c4f',
        },
        zone: {
          z1: '#22c55e',
          z2: '#eab308',
          z3: '#f97316',
          z4: '#ef4444',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(16,24,40,0.08), 0 1px 2px rgba(16,24,40,0.04)',
        lift: '0 8px 24px rgba(16,24,40,0.10)',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
    },
  },
  plugins: [],
}
