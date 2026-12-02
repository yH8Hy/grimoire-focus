import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        obsidian:   '#0b0912',
        plum:       '#161224',
        'ink-border': '#2d2445',
        gold:       '#d4af37',
        teal:       '#5eead4',
        ember:      '#f59e0b',
        crimson:    '#e11d48',
        parchment:  '#e8dcc8',
        mist:       '#9d8fb0',
      },
      fontFamily: {
        display: ['Cinzel', 'Georgia', 'serif'],
        body:    ['-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono:    ['ui-monospace', 'Cascadia Code', 'Fira Code', 'monospace'],
      },
      keyframes: {
        hauntedPulse: {
          '0%, 100%': { boxShadow: '0 0 6px #5eead4, 0 0 12px rgba(94,234,212,0.2)' },
          '50%':       { boxShadow: '0 0 14px #5eead4, 0 0 28px rgba(94,234,212,0.45)' },
        },
        goldBurst: {
          '0%':   { opacity: '1', transform: 'scale(1)' },
          '60%':  { opacity: '0.8', transform: 'scale(1.5)' },
          '100%': { opacity: '0', transform: 'scale(2.2)' },
        },
        fadeSlideIn: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        'haunted-pulse': 'hauntedPulse 2s ease-in-out infinite',
        'gold-burst':    'goldBurst 0.6s ease-out forwards',
        'fade-in':       'fadeSlideIn 0.3s ease-out',
        shimmer:         'shimmer 2.5s linear infinite',
      },
    },
  },
  plugins: [],
} satisfies Config
