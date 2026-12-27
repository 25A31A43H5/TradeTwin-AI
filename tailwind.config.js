/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: 'rgb(var(--surface-950) / <alpha-value>)',
          900: 'rgb(var(--surface-900) / <alpha-value>)',
          850: 'rgb(var(--surface-850) / <alpha-value>)',
          800: 'rgb(var(--surface-800) / <alpha-value>)',
          750: 'rgb(var(--surface-750) / <alpha-value>)',
          700: 'rgb(var(--surface-700) / <alpha-value>)',
          600: 'rgb(var(--surface-600) / <alpha-value>)',
        },
        teal: {
          300: 'rgb(var(--accent-text) / <alpha-value>)',
          400: '#35978b',
          500: '#177568',
          600: '#0e6257',
          700: '#0b544a',
        },
        rose: { 200:'#9f3049', 300:'#b1324b', 400:'#d55368', 500:'#d64e61' },
        amber: { 200:'#805000', 300:'#946100', 400:'#b27a14', 500:'#c38b26' },
        emerald: { 200:'#14694e', 300:'#147659', 400:'#27a27c', 500:'#1b9a70' },
        sky: { 200:'#22577f', 300:'#28618c', 400:'#408ab1', 500:'#458db7' },
        ink: {
          primary: 'rgb(var(--ink-primary) / <alpha-value>)',
          secondary: 'rgb(var(--ink-secondary) / <alpha-value>)',
          muted: 'rgb(var(--ink-muted) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        panel: '0 2px 12px rgba(28, 47, 57, 0.055)',
        glow: '0 1px 3px rgba(23,117,104,0.12)',
      },
    },
  },
  plugins: [],
};
