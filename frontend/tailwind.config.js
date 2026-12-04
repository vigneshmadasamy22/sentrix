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
          bg: "#050505",
          secondary: "#101010",
          surface: "#171717",
          surfaceHover: "#1F1F23",
          border: "#26262B",
          red: "#EF3340",
          darkRed: "#A71928",
          text: "#F5F5F5",
          muted: "#A1A1AA",
          dim: "#71717A",
        },
      },
      boxShadow: {
        'red-subtle': '0 0 24px -4px rgba(239, 51, 64, 0.22)',
        'red-focus': '0 0 0 1px rgba(239, 51, 64, 0.45), 0 0 22px -6px rgba(239, 51, 64, 0.25)',
        'red-shield': '0 0 40px 2px rgba(239, 51, 64, 0.35)',
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
