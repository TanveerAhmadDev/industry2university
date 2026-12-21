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
        success: v('success'),
        danger: v('danger'),
        side: { DEFAULT: v('side'), line: v('side-line'), ink: v('side-ink'), muted: v('side-muted') },
        warn: v('warn'),
        info: v('info'),
      },
      // Tighter corners than Tailwind's defaults: crisp, tool-like
      borderRadius: { md: '5px', lg: '6px', xl: '8px', '2xl': '10px' },
      fontFamily: {
        sans: ['var(--font-geist-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 0 rgb(var(--shadow) / .03)',
        lift: '0 1px 2px rgb(var(--shadow) / .05), 0 4px 12px -4px rgb(var(--shadow) / .08)',
        pop: '0 0 0 1px rgb(var(--shadow) / .04), 0 12px 32px -8px rgb(var(--shadow) / .25)',
        glow: '0 0 0 3px rgb(var(--accent) / .2)',
      },
      keyframes: {
        'fade-up': { from: { opacity: '0', transform: 'translateY(6px)' }, to: { opacity: '1', transform: 'none' } },
        'slide-in': { from: { opacity: '0', transform: 'translateX(16px)' }, to: { opacity: '1', transform: 'none' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
      },
      animation: {
        'fade-up': 'fade-up .2s cubic-bezier(.2,.7,.2,1) both',
        'slide-in': 'slide-in .3s cubic-bezier(.2,.7,.2,1) both',
        'fade-in': 'fade-in .2s ease-out both',
      },
    },
  },
  plugins: [],
};
export default config;
