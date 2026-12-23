/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        canvas: '#090909',
        sidebar: '#0D0D0D',
        elevated: '#111111',
        surface: '#141414',
        card: '#151515',
        borderSubtle: '#262626',
        borderHover: '#363636',
        textPrimary: '#F5F5F5',
        textSecondary: '#A1A1AA',
        textMuted: '#858585',
        limeAccent: '#D4FF72',
      },
    },
  },
  plugins: [],
};
