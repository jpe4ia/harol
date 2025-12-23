import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'primary': '#1a1a2e',
        'primary-light': '#16213e',
        'accent': '#e94560',
        'accent-gold': '#d4af37',
        'text-dark': '#1a1a2e',
        'text-muted': '#64748b',
        'bg-light': '#f8fafc',
      },
      fontFamily: {
        'sans': ['var(--font-dm-sans)', 'DM Sans', 'system-ui', 'sans-serif'],
        'serif': ['var(--font-cormorant)', 'Cormorant Garamond', 'Georgia', 'serif'],
        'display': ['var(--font-cormorant)', 'Cormorant Garamond', 'serif'],
        'body': ['var(--font-dm-sans)', 'DM Sans', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.6s ease-out forwards',
        'slide-up': 'slideUp 0.6s ease-out forwards',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}
export default config
