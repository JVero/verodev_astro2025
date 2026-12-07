import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderMdx } from './helpers/render-mdx.mjs';

test('emits ref button followed by inline note span', async () => {
  const html = await renderMdx('Depth is linear.((1)) Next.\n\n```sidenote 1\nSee **Dyck** work.\n```\n');
  assert.match(html, /<button type="button" class="sidenote-ref" aria-expanded="false" aria-controls="sidenote-1" aria-label="Sidenote 1">1<\/button><\/span><span class="sidenote" id="sidenote-1" role="note"><span class="sidenote-num">1<\/span>See <strong>Dyck<\/strong> work\.<\/span>/);
  assert.doesNotMatch(html, /sidenotes-container|data-content|<pre/);
});

test('renders inline code and links in notes', async () => {
  const html = await renderMdx('A((1))\n\n```sidenote 1\nUse `x` and [y](https://e.com).\n```\n');
  assert.match(html, /<code>x<\/code>/);
  assert.match(html, /<a href="https:\/\/e.com">y<\/a>/);
});

test('supports two refs in one paragraph and refs in list items', async () => {
  const html = await renderMdx('A((1)) B((2))\n\n- item((3))\n\n```sidenote 1\none\n```\n\n```sidenote 2\ntwo\n```\n\n```sidenote 3\nthree\n```\n');
  for (const n of [1, 2, 3]) assert.match(html, new RegExp(`id="sidenote-${n}"`));
});

test('leaves ((N)) inside inline code alone', async () => {
  const html = await renderMdx('Write `((1))` literally.\n');
  assert.match(html, /<code>\(\(1\)\)<\/code>/);
});

test('fails on a ref without a note', async () => {
  await assert.rejects(renderMdx('A((4))\n'), /Sidenote 4/);
});

test('fails on block content in a note', async () => {
  await assert.rejects(renderMdx('A((1))\n\n```sidenote 1\nPara one.\n\nPara two.\n```\n'), /Sidenote 1.*inline/);
});

test('fails on a ref in a heading or blockquote', async () => {
  await assert.rejects(renderMdx('## Title((1))\n\n```sidenote 1\nx\n```\n'), /Sidenote 1.*paragraph/);
  await assert.rejects(renderMdx('> quote((1))\n\n```sidenote 1\nx\n```\n'), /Sidenote 1.*paragraph/);
});

test('drops an unreferenced note block silently', async () => {
  const html = await renderMdx('Plain.\n\n```sidenote 9\nunused\n```\n');
  assert.doesNotMatch(html, /sidenote|unused/);
});

test('keeps the ref on the same line as the word before it', async () => {
  const html = await renderMdx('How deep it is.((1)) Next.\n\n```sidenote 1\nx\n```\n');
  assert.match(html, /How deep it <span class="sidenote-anchor">is\.<button/);
});

test('fails on a ref inside a link or emphasis', async () => {
  await assert.rejects(renderMdx('[text((1))](https://e.com)\n\n```sidenote 1\nx\n```\n'), /Sidenote 1.*inside/);
  await assert.rejects(renderMdx('*word((1))*\n\n```sidenote 1\nx\n```\n'), /Sidenote 1.*inside/);
});

test('anchors a ref that follows inline formatting', async () => {
  const note = '\n\n```sidenote 1\nx\n```\n';
  assert.match(await renderMdx('A **bold**((1)) end.' + note), /<span class="sidenote-anchor"><strong>bold<\/strong><button/);
  assert.match(await renderMdx('A `code`((1)) end.' + note), /<span class="sidenote-anchor"><code>code<\/code><button/);
  assert.match(await renderMdx('A [link](https://e.com)((1)) end.' + note), /<span class="sidenote-anchor"><a href="https:\/\/e.com">link<\/a><button/);
});

test('anchors a ref that follows a space', async () => {
  const html = await renderMdx('A word ((1)) end.\n\n```sidenote 1\nx\n```\n');
  assert.match(html, /A <span class="sidenote-anchor">word <button/);
});

test('fails on a ref inside MDX JSX or a list in a blockquote', async () => {
  await assert.rejects(renderMdx('<div>\n\nText((1))\n\n</div>\n\n```sidenote 1\nx\n```\n'), /Sidenote 1.*paragraph/);
  await assert.rejects(renderMdx('> - item((1))\n\n```sidenote 1\nx\n```\n'), /Sidenote 1.*paragraph/);
});

test('allows a ref in a nested list item', async () => {
  const html = await renderMdx('- a\n  - b((1))\n\n```sidenote 1\nx\n```\n');
  assert.match(html, /id="sidenote-1"/);
});

test('fails when the same note number is referenced twice', async () => {
  await assert.rejects(renderMdx('A((1)) and B((1))\n\n```sidenote 1\nx\n```\n'), /Sidenote 1.*more than once/);
});

test('fails when two sidenote blocks share a number', async () => {
  await assert.rejects(renderMdx('A((1))\n\n```sidenote 1\nx\n```\n\n```sidenote 1\ny\n```\n'), /Sidenote 1.*defined more than once/);
});

test('fails on a ref nested inside a note', async () => {
  await assert.rejects(renderMdx('A((1))\n\n```sidenote 1\nsee ((2))\n```\n\n```sidenote 2\ny\n```\n'), /Sidenote 1.*cannot contain another sidenote/);
});
