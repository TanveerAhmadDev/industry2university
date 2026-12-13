import type { Config } from 'tailwindcss';

// Every colour is a CSS variable (see globals.css) so the whole app switches
// between light and dark themes, and opacity modifiers like `bg-ink/5` still work.
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        canvas: v('canvas'),
        surface: v('surface'),
        subtle: v('subtle'),
        line: v('line'),
        ink: v('ink'),
        muted: v('muted'),
        faint: v('faint'),
        accent: { DEFAULT: v('accent'), dark: v('accent-dark'), soft: v('accent-soft'), fg: v('accent-fg') },
        danger: v('danger'),
        warn: v('warn'),
        info: v('info'),
      },
      fontFamily: {
        sans: ['var(--font-geist-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgb(var(--shadow) / .05), 0 1px 1px rgb(var(--shadow) / .03)',
        lift: '0 1px 2px rgb(var(--shadow) / .06), 0 12px 32px -12px rgb(var(--shadow) / .18)',
        pop: '0 2px 4px rgb(var(--shadow) / .06), 0 16px 40px -12px rgb(var(--shadow) / .28)',
        glow: '0 0 0 4px rgb(var(--accent) / .14)',
      },
      keyframes: {
        'fade-up': { from: { opacity: '0', transform: 'translateY(6px)' }, to: { opacity: '1', transform: 'none' } },
        'slide-in': { from: { opacity: '0', transform: 'translateX(16px)' }, to: { opacity: '1', transform: 'none' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
      },
      animation: {
        'fade-up': 'fade-up .35s cubic-bezier(.2,.7,.2,1) both',
        'slide-in': 'slide-in .3s cubic-bezier(.2,.7,.2,1) both',
        'fade-in': 'fade-in .2s ease-out both',
      },
    },
  },
  plugins: [],
};
export default config;
