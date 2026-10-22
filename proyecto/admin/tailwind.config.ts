import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        chalk: '#E8E5DF', chalk2: '#DCD8D0', paper: '#F5F3EF', ink: '#121110',
        camel: '#B07A4B', sale: '#C2361F', ok: '#18502C', okbg: '#DDEFE3', warn: '#5A4300', warnbg: '#F6E2A8',
      },
      fontFamily: {
        display: ['var(--f-display)', 'Arial Narrow', 'Impact', 'sans-serif'],
        body: ['var(--f-body)', 'Helvetica Neue', 'Arial', 'sans-serif'],
        mono: ['var(--f-mono)', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
