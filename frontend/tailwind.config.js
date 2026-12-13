/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#14263D',
          dark: '#0d1929',
          light: '#1e385c'
        },
        brand: {
          blue: '#2563EB',
          teal: '#0F766E',
          success: '#15803D',
          warning: '#D97706',
          danger: '#B91C1C',
        },
        app: {
          bg: '#F8FAFC',
          card: '#FFFFFF',
          border: '#E2E8F0'
        }
      },
      borderRadius: {
        'card': '12px',
        'interactive': '8px',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
