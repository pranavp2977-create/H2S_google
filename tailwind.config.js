/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        charcoal: {
          950: '#080A09',
          900: '#0E120F',
          800: '#141915',
          700: '#1D241E',
        },
        brand: {
          green: '#35B420',
          emerald: '#288918',
          sage: '#98A69B',
          mint: '#E9EFEA',
          border: '#232B24',
          danger: '#EF4444',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'SF Pro Display',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          'JetBrains Mono',
          'Fira Code',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'monospace',
        ],
      },
    },
  },
  plugins: [],
};
