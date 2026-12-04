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
          bg: "#050509",
          secondary: "#0E0E14",
          surface: "rgba(18, 18, 26, 0.72)",
          red: "#FF304C",
          crimson: "#E11D48",
          text: "#F8F8FA",
          muted: "#A7A7B5",
          dim: "#6B6B7B",
        },
      },
      boxShadow: {
        'glass-dark': '0 18px 48px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.06)',
        'glass-red': '0 18px 44px rgba(0, 0, 0, 0.78), 0 0 28px -8px rgba(255, 48, 76, 0.40), inset 0 1px 0 rgba(255, 160, 175, 0.14)',
        'red-glow': '0 0 24px -4px rgba(255, 48, 76, 0.45)',
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
