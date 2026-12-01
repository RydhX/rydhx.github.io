/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      monolith: 'rgb(28 28 28 / <alpha-value>)',
      'monolith-deep': 'rgb(14 14 14 / <alpha-value>)',
      'monolith-border': 'rgba(255, 255, 255, 0.12)',
      'monolith-border-light': 'rgba(28, 28, 28, 0.15)',
      canvas: 'rgb(244 244 242 / <alpha-value>)',
      'acid-volt': 'rgb(184 242 0 / <alpha-value>)',
      'signal-pulse': 'rgb(255 22 117 / <alpha-value>)',
    },
    fontFamily: {
      sans: ['"Plus Jakarta Sans"', 'sans-serif'],
      serif: ['"Newsreader"', 'serif'],
      mono: ['"Space Grotesk"', 'sans-serif'],
    },
    extend: {
      letterSpacing: {
        headline: '-0.05em',
        telemetry: '0.1em',
      },
      lineHeight: {
        headline: '0.9',
      },
    },
  },
  plugins: [],
};
