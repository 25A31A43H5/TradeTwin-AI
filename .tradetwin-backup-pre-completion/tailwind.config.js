/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#060c18',
          900: '#0a1222',
          850: '#0e192e',
          800: '#132039',
          750: '#182946',
          700: '#203559',
          600: '#2d4a78',
        },
        teal: {
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#14b8a6',
          600: '#0d9488',
          700: '#0f766e',
        },
        ink: {
          primary: '#eef3fa',
          secondary: '#9ab0cc',
          muted: '#697f9f',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        panel: '0 1px 0 0 rgba(255, 255, 255, 0.03) inset, 0 12px 32px -12px rgba(2, 6, 16, 0.65)',
        glow: '0 0 24px -6px rgba(20, 184, 166, 0.25)',
      },
    },
  },
  plugins: [],
};
