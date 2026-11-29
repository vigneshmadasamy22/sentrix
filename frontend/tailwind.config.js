/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        guard: {
          bg: "#060d0a",
          card: "#0b1713",
          cardHover: "#10211b",
          border: "#183228",
          borderGlow: "#254d3e",
          primary: "#10b981", // emerald
          primaryDark: "#059669",
          champagne: "#d4af37", // champagne gold
          champagneLight: "#f3e5ab",
          accent: "#22c55e",
          danger: "#ef4444",
          warning: "#f59e0b",
          info: "#0ea5e9",
          text: "#e2e8f0",
          textMuted: "#84988f",
          textDim: "#51635b"
        }
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
        sans: ['Inter', 'system-ui', 'sans-serif']
      }
    },
  },
  plugins: [],
}
