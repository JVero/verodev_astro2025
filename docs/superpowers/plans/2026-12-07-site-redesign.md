# vero.dev Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the type system with IBM Plex plus Schibsted Grotesk sidenotes, and give posts a card-less, distill-style layout with CSS-floated sidenotes and three figure widths.

**Architecture:** The remark sidenote plugin is rewritten to emit each note inline beside its reference, as a `<span>` rendered at build time, so CSS can float it into a margin column. That replaces the JS that measured and placed notes. The post page drops its card and becomes a 34rem text column with a 13rem margin column; `.l-text`, `.l-wide` and `.l-full` set block widths. Fonts change through the CSS variables in `global.css` and the Tailwind `fontFamily` entries, so most components follow without edits.

**Tech Stack:** Astro 5, MDX (`@mdx-js/mdx` 3), React 19 islands, Tailwind 4 with the typography plugin, and `node --test` for plugin and helper tests.

**Spec:** `docs/superpowers/specs/2026-12-07-site-redesign-design.md`

## Global Constraints

- Fonts: IBM Plex Serif (400, 500, 400 italic), IBM Plex Sans (400, 500, 600), IBM Plex Mono (400, 500) and Schibsted Grotesk (400, 600), loaded from Google Fonts with `display=swap`. Newsreader is removed everywhere.
- CSS variables: `--serif` is Plex Serif, `--sans` is Plex Sans, `--mono` is Plex Mono, and `--note` is Schibsted Grotesk, each with a system fallback stack.
- No color token values change, in light or dark mode.
- Post grid: text column `34rem`, gap `2.75rem`, margin column `13rem`, for a total of `49.75rem`. The margin column only appears at `min-width: 900px`.
- Sidenotes: Schibsted Grotesk 400, 13.5px, line-height 1.45; 12px left padding; 1.5px left rule in `color-mix(in srgb, var(--rust) 35%, transparent)`; the number in rust, weight 600, 11px, on its own line.
- Post body text: Plex Serif 18px, line-height 1.7. Post headings h2 and h3 use Plex Sans 600.
- No runtime dependencies are added. Dev dependencies for tests are allowed.
- No copy or content-schema changes. No new sections.
- `npm run build` must pass at the end of every task.

## Review Focus

1. **A figure grows after interaction.** For example, ConnectDots results appear. Notes after the figure must still sit beside their paragraphs. Task 3 includes this browser check.
2. **Two references in one paragraph, or in consecutive short paragraphs.** Notes stack and never overlap. Task 3 includes this browser check.
3. **Viewport near the breakpoint (880–920px).** There's no horizontal scrollbar, and wide figures never overflow the viewport. Task 3 includes this browser check.
4. **Keyboard user on a narrow screen.** Tab reaches the note number, Enter or Space toggles the note, and `aria-expanded` follows. Covered in Task 3.
5. **An author mistake in a note:** a reference with no note, a note with block content, or a reference in a heading or blockquote. The build fails with a message naming the note number. Task 1 has a test for each.

---

### Task 0: Commit spec and plan

- [ ] **Step 1: Commit**

```bash
git add .gitignore docs/superpowers/specs/2026-12-07-site-redesign-design.md docs/superpowers/plans/2026-12-07-site-redesign.md
git commit -m "docs: redesign spec and implementation plan"
```

---

### Task 1: Rewrite the sidenote remark plugin to emit inline notes

**Files:**
- Modify: `src/plugins/remark-sidenotes.mjs` (rewrite)
- Create: `tests/remark-sidenotes.test.mjs`
- Create: `tests/helpers/render-mdx.mjs`
- Modify: `package.json` (add a `"test": "node --test tests/"` script; add `@mdx-js/mdx@^3.1.1` and `unist-util-visit-parents@^6.0.2` as dependencies, since the plugin now imports `unist-util-visit-parents` directly)

**Interfaces:**
- Produces this HTML for each reference `((N))` with a matching ` ```sidenote N ` block:
  ```html
  <button type="button" class="sidenote-ref" aria-expanded="false" aria-controls="sidenote-N" aria-label="Sidenote N">N</button><span class="sidenote" id="sidenote-N" role="note"><span class="sidenote-num">N</span>…inline content…</span>
  ```
  Task 3 styles and toggles these exact class names and attributes. Nothing else is emitted: there is no `.sidenotes-container` and no `data-content`.
- `renderMdx(source: string): Promise<string>` in `tests/helpers/render-mdx.mjs` compiles with `@mdx-js/mdx` (`outputFormat: 'function-body'`, `remarkPlugins: [remarkSidenotes]`), runs it with `react/jsx-runtime`, and returns `renderToStaticMarkup` output.

- [ ] **Step 1: Write the failing tests** in `tests/remark-sidenotes.test.mjs`:

```js
test('emits ref button followed by inline note span', async () => {
  const html = await renderMdx('Depth is linear.((1)) Next.\n\n```sidenote 1\nSee **Dyck** work.\n```\n');
  assert.match(html, /<button type="button" class="sidenote-ref" aria-expanded="false" aria-controls="sidenote-1" aria-label="Sidenote 1">1<\/button><span class="sidenote" id="sidenote-1" role="note"><span class="sidenote-num">1<\/span>See <strong>Dyck<\/strong> work\.<\/span>/);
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
```

- [ ] **Step 2: Run the tests to confirm they fail**

Run: `npm test`
Expected: FAIL. The old plugin emits `.sidenotes-container` and `<sup>`.

- [ ] **Step 3: Rewrite `remarkSidenotes()` in `src/plugins/remark-sidenotes.mjs`**

Keep the current collection pass for ` ```sidenote N ` code nodes and the `((N))` regex. Parse each note's content with `this.parse(content)`, using the host processor's own parser, so MDX and `.md` both work. It must yield exactly one `paragraph` child; otherwise throw `Sidenote N must be a single line of inline content (no paragraphs, lists, code blocks or images)`. Use `visitParents` for references. The nearest block ancestor must be a `paragraph` whose parent is `root` or `listItem`; otherwise throw `Sidenote N must be referenced from a body paragraph or list item`. Throw `Sidenote N has no matching sidenote block` for a missing note. Emit the two nodes from the Interfaces block as `mdxJsxTextElement`s (keep the existing `attr()` helper), with the note's paragraph children as the span's children after the `.sidenote-num` span. Skip `inlineCode` (the regex never sees it, since it isn't a `text` node). In plain `.md` files, `mdxJsxTextElement` isn't available, so emit `html` nodes there instead. The site's posts are MDX; supporting `.md` is a fallback, not a test target.

- [ ] **Step 4: Run the tests to confirm they pass**

Run: `npm test`
Expected: all 8 PASS.

- [ ] **Step 5: Build**

Run: `npm run build`
Expected: success. No post uses sidenotes yet, so the output is unchanged.

- [ ] **Step 6: Commit**

```bash
git add src/plugins/remark-sidenotes.mjs tests/ package.json package-lock.json
git commit -m "feat: emit sidenotes inline for CSS margin placement"
```

---

### Task 2: Swap the type system to Plex and Schibsted Grotesk

**Files:**
- Modify: `src/layouts/Layout.astro:38` (font `<link>`)
- Modify: `src/styles/global.css` (`:root` font variables; `.prose-vero` block; `.section-heading`; `.post-title`; `.post-date`; `.figure-title`; `.data-table-mono`; `.references`; `.citation-ref`; drop-cap rule)
- Modify: `src/tailwind.config.mjs` (`fontFamily`)
- Modify: `src/components/CiteThis.astro` (`<style>` block)

**Interfaces:**
- Produces the CSS variables `--serif`, `--sans`, `--mono` and `--note`, and the Tailwind classes `font-serif`, `font-sans` and `font-mono`. Tasks 3 and 4 use these names.

- [ ] **Step 1: Replace the Newsreader `<link>`**

Use one Google Fonts css2 URL with `family=IBM+Plex+Serif:ital,wght@0,400;0,500;1,400`, `family=IBM+Plex+Sans:wght@400;500;600`, `family=IBM+Plex+Mono:wght@400;500`, `family=Schibsted+Grotesk:wght@400;600` and `display=swap`. Keep the two preconnect tags.

- [ ] **Step 2: Set the variables and Tailwind families**

```css
--serif: "IBM Plex Serif", ui-serif, Georgia, serif;
--sans: "IBM Plex Sans", -apple-system, system-ui, sans-serif;
--mono: "IBM Plex Mono", ui-monospace, "SF Mono", Menlo, monospace;
--note: "Schibsted Grotesk", -apple-system, system-ui, sans-serif;
```

Mirror `serif`, `sans` and `mono` in `tailwind.config.mjs`.

- [ ] **Step 3: Restyle the prose**

Set `.prose-vero` to `font-size: 1.125rem; line-height: 1.7;` and remove `oldstyle-nums`. Change h2 and h3 to `font-family: var(--sans); font-weight: 600; letter-spacing: -0.01em`, with h2 at `1.25rem` and h3 at `1.0625rem`. Prose `code` uses `var(--mono)`. Delete the drop-cap rule (`p:first-of-type::first-letter`). Change `.data-table-mono` to `var(--mono)`. Change `.citation-ref` and `.references` to `var(--sans)`; they already reference the variable, so confirm rather than edit. Make `.post-date` `var(--mono)` at `0.75rem`. `.figure-title` becomes `var(--sans)` weight 500 at `0.9375rem`, with no serif. In `CiteThis.astro`, `.cite-heading` becomes `var(--sans)` 600 `1rem` and `.cite-text` stays `var(--serif)`.

- [ ] **Step 4: Check that nothing still names Newsreader**

Run: `grep -rn "Newsreader" src design-system.md`
Expected: matches only in `design-system.md`, which documents other apps. Leave it.

- [ ] **Step 5: Build and look**

Run `npm run build && npm run preview`. Open `/blog/second-post` and `/` in Chrome at 1280px. Expected: Plex everywhere, no fallback serif, and no drop cap.

- [ ] **Step 6: Commit**

```bash
git add -A src/layouts/Layout.astro src/styles/global.css src/tailwind.config.mjs src/components/CiteThis.astro
git commit -m "style: switch type system to IBM Plex"
```

---

### Task 3: Card-less post layout, figure widths and CSS sidenotes

**Files:**
- Modify: `src/pages/blog/[slug].astro` (remove `.post-card`, new header, reading time, prev/next, remove `SidenotesInit`)
- Delete: `src/components/SidenotesInit.astro`
- Create: `src/components/SidenoteToggle.astro` (the narrow-screen toggle script)
- Create: `src/components/Figure.astro`
- Create: `src/lib/reading-time.ts`
- Create: `tests/reading-time.test.ts`
- Modify: `src/styles/global.css` (replace the whole `/* --- Sidenotes` section, including `.sidenote-popover` and `.sidenote-label`; add a `/* --- Post grid` section; `.figure-panel` width)
- Temporary: `src/content/blog/zz-sidenote-check.mdx`, deleted in Step 9

**Interfaces:**
- Consumes: the Task 1 markup (`.sidenote-ref[aria-expanded][aria-controls]`, `.sidenote`, `.sidenote-num`) and the Task 2 variables.
- Produces: the `.post-body` container class; the `.l-text`, `.l-wide` and `.l-full` block classes; `<Figure size?: 'text' | 'wide' | 'full' (default 'wide')>` rendering `<figure class="l-{size}"><slot/><figcaption><slot name="caption"/></figcaption></figure>`, where the figcaption is omitted when there's no caption slot; and `readingTime(text: string): number`, which returns whole minutes at 230 words per minute with a minimum of 1.

- [ ] **Step 1: Write the reading-time tests**

```ts
test('230 words is 1 minute', () => assert.equal(readingTime('w '.repeat(230)), 1));
test('691 words rounds up to 4', () => assert.equal(readingTime('w '.repeat(691)), 4));
test('empty text is 1 minute', () => assert.equal(readingTime(''), 1));
test('ignores import lines and JSX tags', () => assert.equal(readingTime("import X from 'y';\n<X client:load />\n" + 'w '.repeat(460)), 2));
```

Run `npm test`. Expected: FAIL (module missing). Implement it in `src/lib/reading-time.ts`, then run `npm test` again. Expected: PASS.

- [ ] **Step 2: Add the post grid CSS**

`.post-body` is `max-width: 34rem` and `position: relative`. At `@media (min-width: 900px)`:
- `.sidenote` uses `float: right; clear: right; width: 13rem; margin-right: -15.75rem; margin-top: 0.3rem; margin-bottom: 1rem`, plus the typography from Global Constraints.
- `.sidenote-num` is `display: block`.
- `.sidenote-ref` is a plain inline superscript-looking button: rust Plex Sans 600 at 0.62em, `vertical-align: super`, no background or border, `cursor: default`.
- `.l-wide` and `.figure-panel` (inside `.post-body`) are `width: calc(100% + 15.75rem); clear: right`.
- `.l-full` is `width: 100vw; margin-left: calc(50% - 50vw); clear: right` (no horizontal scrollbar; set `overflow-x: clip` on `body`).

Below 900px:
- `.sidenote` is `display: none`. When `.sidenote-ref[aria-expanded="true"] + .sidenote`, it's `display: block; margin: 0.5rem 0 0.75rem` with the same rule styling.
- `.l-wide` and `.l-full` are `width: 100%`.
- `.sidenote-ref` has `cursor: pointer`.

The current `.figure-panel` negative side margins (`-1rem` and `-1.5rem`) apply only below 900px.

- [ ] **Step 3: Add the toggle script**

`SidenoteToggle.astro` holds a `<script>` with one delegated `click` listener on `document`. It matches `.sidenote-ref` and only acts when `matchMedia('(max-width: 899.98px)').matches`, flipping `aria-expanded`. The button handles Enter and Space natively. Import it in `[slug].astro` in place of `SidenotesInit`, then delete `SidenotesInit.astro`.

- [ ] **Step 4: Rebuild the post page**

In `[slug].astro`, `main` becomes `mx-auto px-6 max-w-[calc(49.75rem+3rem)]`. The article has no card wrapper, and the prose div gets `class="post-body prose prose-vero max-w-none"`.

The header is:
- a kicker `<p class="post-kicker">` holding `post.data.tags?.[0]` (`var(--mono)`, 11.5px, uppercase, `0.08em` tracking, rust), omitted when there are no tags;
- the h1 in `var(--serif)` 500, `clamp(2.25rem, 5vw, 2.625rem)`, `-0.02em`, constrained to 34rem;
- the dek in `var(--serif)` 1.25rem, line-height 1.45, `--ink-mid`;
- a metadata row in `var(--mono)` 0.75rem `--ink-muted`: date · `{readingTime(post.body ?? '')} min read` · "Interactive" when tagged, with `border-bottom: 1px solid var(--rule-med)` and `padding-bottom: 1.125rem`.

Keep the "All posts" back link in Plex Sans. The prev and next links drop `bg-vero-card/60` and `hover:bg-vero-card`, keep the border, and title them in `font-serif`. Keep `<CiteThis>` after the prose, inside `.post-body`'s width.

- [ ] **Step 5: Add `Figure.astro`** with the props in Interfaces.

- [ ] **Step 6: Create the temporary check post**

Create `src/content/blog/zz-sidenote-check.mdx`. It's not a draft (drafts aren't routed), so it shows on the index until Step 9. Include:
- a paragraph with two refs;
- a long note immediately before a `<Figure size="wide">` holding a 300px-tall placeholder div;
- a `<Figure size="full">`;
- a list item with a ref;
- `<ConnectDotsTask client:load />` followed by a short paragraph with a ref.

- [ ] **Step 7: Check in the browser** (`npm run dev`, Chrome)

- At 1280px: notes sit in the margin beside their refs; the two notes in one paragraph stack without overlap; the wide figure starts below the long note, with blank space in the text column (accepted by spec); the full figure spans the viewport with no horizontal scrollbar.
- Complete the ConnectDots task until its results appear. The note after it stays beside its paragraph.
- At 900px and 880px: no horizontal scrollbar at either width.
- At 390px: notes are hidden. Tab to a ref, press Enter, and the note opens below and `aria-expanded="true"`; press Enter again to close it.
- Toggle dark mode: the note rule, kicker and metadata row are all legible.
- Open `/blog/second-post`: the figures are wide, and nothing overlaps.

- [ ] **Step 8: Run tests and build**

Run: `npm test && npm run build`
Expected: all tests pass and the build succeeds.

- [ ] **Step 9: Delete the check post and commit**

```bash
rm src/content/blog/zz-sidenote-check.mdx
git add -A src/pages/blog src/components src/lib src/styles/global.css tests
git commit -m "feat: card-less post grid with CSS sidenotes and figure widths"
```

---

### Task 4: Site chrome, home, blog index and resume

**Files:**
- Modify: `src/layouts/Layout.astro:53,79` (nav and footer containers, wordmark font)
- Modify: `src/pages/index.astro`, `src/pages/blog/index.astro`, `src/pages/resume.astro:105`
- Modify: `src/components/PostList.astro`, `src/components/ResumeEntry.astro` (only if they hardcode font families)
- Modify: `src/styles/global.css` (`.section-heading`, `.post-title`, `.nav-link`)

**Interfaces:**
- Consumes: the Task 2 variables and Tailwind font classes.

- [ ] **Step 1: Align the site container**

Change every `max-w-3xl` in the listed files to `max-w-[calc(49.75rem+3rem)]`. Header, footer and page content edges then line up with the post grid. On home, blog index and resume, inner text blocks keep their existing `max-w-[..ch]` limits.

- [ ] **Step 2: Update the wordmark and nav**

The wordmark becomes `font-sans` 600 at `1.125rem`, `-0.01em`, still rust, and keeps the SVG glyph. `.nav-link` stays `var(--sans)` 500.

- [ ] **Step 3: Update the home page and post list**

- The name h1 becomes `font-serif` weight 500, `-0.02em`.
- The tagline stays `font-serif`.
- `.section-heading` becomes a kicker label: `var(--mono)` 0.75rem uppercase, `0.08em` tracking, `--ink-muted`, keeping the trailing rule.
- `.post-title` stays `var(--serif)` weight 500 at `1.25rem`.
- `PostList` loses `bg-vero-card` and `shadow-paper` and keeps the border and rounded corners, consistent with the card-less posts. The hover background stays.

- [ ] **Step 4: Update the blog index and resume**

The blog index h1 becomes `font-serif` 500. On the resume, only the font classes change; swap any hardcoded serif or monospace names for the variables.

- [ ] **Step 5: Build and look**

Run `npm run build && npm run preview`. In Chrome at 1280px and 390px, in both themes, check `/`, `/blog`, `/resume` and `/blog/first-post`. Expected: header, content and footer edges are aligned, and there's no Newsreader or system-serif fallback. The home trace figure still animates.

- [ ] **Step 6: Commit**

```bash
git add -A src/layouts src/pages src/components src/styles/global.css
git commit -m "style: apply Plex type and aligned container to site chrome and pages"
```
