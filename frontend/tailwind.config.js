/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          coral:   '#C96442',
          coralhover: '#B5573A',
          amber:   '#8B6914',
          warm:    '#D4A27F',
          offwhite:'#F7F3EE',
          sidebar: '#111111',
          surface: '#1A1A1A',
          card:    '#222222',
          border:  '#2E2E2E',
          muted:   '#888888',
          text:    '#E8E3DC',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.04)',
        elevated: '0 4px 16px rgba(0,0,0,0.6)',
      },
    },
  },
  plugins: [],
}
