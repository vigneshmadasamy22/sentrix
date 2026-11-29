/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cyber: {
          bg: "#07111F",
          bgSecondary: "#0B1929",
          glass: "rgba(16, 36, 58, 0.72)",
          glassHover: "rgba(22, 48, 77, 0.82)",
          glassCard: "rgba(13, 29, 47, 0.70)",
          border: "rgba(0, 229, 255, 0.18)",
          borderGlow: "rgba(0, 229, 255, 0.40)",
          cyan: "#00E5FF",
          teal: "#00D4A6",
          blue: "#38BDF8",
          textMain: "#E6F1FF",
          textSecondary: "#A7B8CC",
          textMuted: "#8496AA",
          warning: "#FFB020",
          critical: "#FF3B55"
        }
      },
      boxShadow: {
        'glass-glow': '0 0 25px -5px rgba(0, 229, 255, 0.15)',
        'cyan-glow': '0 0 20px 0px rgba(0, 229, 255, 0.35)',
        'teal-glow': '0 0 20px 0px rgba(0, 212, 166, 0.30)',
        'card-glow': '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif']
      }
    },
  },
  plugins: [],
}
