// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import mdx from '@astrojs/mdx';

import tailwindcss from '@tailwindcss/vite';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkSidenotes from './src/plugins/remark-sidenotes.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://vero.dev',
  markdown: {
    // $...$ is typeset at build time. A post that uses it imports 'katex/dist/katex.min.css'.
    remarkPlugins: [remarkMath, remarkSidenotes],
    rehypePlugins: [[rehypeKatex, { strict: true, throwOnError: true }]],
  },
  integrations: [react(), mdx()],

  vite: {
    plugins: [tailwindcss()]
  }
});