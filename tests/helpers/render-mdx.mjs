import { compile, run } from '@mdx-js/mdx';
import * as runtime from 'react/jsx-runtime';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import remarkSidenotes from '../../src/plugins/remark-sidenotes.mjs';

/** Compile MDX with the site's sidenote plugin and render it to static HTML. */
export async function renderMdx(source) {
  const code = await compile(source, {
    outputFormat: 'function-body',
    remarkPlugins: [remarkSidenotes],
  });
  const { default: Content } = await run(code, { ...runtime, baseUrl: import.meta.url });
  return renderToStaticMarkup(createElement(Content));
}
