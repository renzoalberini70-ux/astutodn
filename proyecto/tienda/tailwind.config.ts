import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        chalk: '#E8E5DF',
        chalk2: '#DCD8D0',
        paper: '#F5F3EF',
        ink: '#121110',
        ink2: '#1E1C1A',
        espresso: '#2A1E17',
        sand: '#D3C5AE',
        camel: '#B07A4B',
        camelhi: '#E3A86B',
        sale: '#C2361F',
      },
      fontFamily: {
        display: ['var(--f-display)', 'Oswald', 'Arial Narrow', 'Impact', 'sans-serif'],
        body: ['var(--f-body)', 'Helvetica Neue', 'Arial', 'sans-serif'],
        mono: ['var(--f-mono)', 'ui-monospace', 'Menlo', 'monospace'],
      },
      maxWidth: { site: '1440px' },
      transitionTimingFunction: { suave: 'cubic-bezier(.2,.7,.1,1)' },
      keyframes: {
        subir: { from: { transform: 'translateY(24px)', opacity: '0' }, to: { transform: 'none', opacity: '1' } },
        revelar: { from: { clipPath: 'inset(100% 0 0 0)' }, to: { clipPath: 'inset(0 0 0 0)' } },
        cinta: { to: { transform: 'translateX(-50%)' } },
      },
      animation: {
        subir: 'subir .8s cubic-bezier(.2,.7,.1,1) backwards',
        revelar: 'revelar 1.3s cubic-bezier(.2,.7,.1,1) backwards',
        cinta: 'cinta 55s linear infinite',
      },
    },
  },
  plugins: [],
};

export default config;
