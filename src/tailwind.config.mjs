/** @type {import('tailwindcss').Config} */
// Colors are defined once as CSS variables in src/styles/global.css.
export default {
  content: [
    "./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}",
  ],
  theme: {
    extend: {
      colors: {
        'vero-bg': 'var(--paper)',
        'vero-card': 'var(--card)',
        'vero-card-hover': 'var(--card-hover)',
        'vero-border': 'var(--rule)',
        'vero-border-med': 'var(--rule-med)',
        'vero-text': 'var(--ink)',
        'vero-text-mid': 'var(--ink-mid)',
        'vero-text-muted': 'var(--ink-muted)',
        'vero-accent': 'var(--rust)',
        'vero-accent-hover': 'var(--rust-deep)',
      },
      fontFamily: {
        'serif': ['"Newsreader"', 'ui-serif', 'Georgia', 'Cambria', 'serif'],
        'sans': ['-apple-system', 'system-ui', '"Segoe UI"', 'sans-serif'],
      },
      boxShadow: {
        'paper': '0 1px 0 rgba(120,110,100,0.05), 0 8px 24px -12px var(--shadow)',
      },
    },
  },
  plugins: [],
}
