# vero.dev redesign: Plex type, distill-style post layout

Date: 2026-12-07
Status: draft, awaiting approval (builder check done)

## Intent

Joe wants vero.dev to look sleeker and less janky without losing its current feel (warm paper, ink, rust, editorial). Two things drive it:

1. **The fonts read as AI-generated.** Newsreader plus the system sans is a common default for AI-built "editorial" sites.
2. **Upcoming posts will be distill.pub-style interactive explainers**, including interpretability work alongside the existing motor-control research, personal projects, and other writing. The post layout has to give visualizations room and keep Tufte-style sidenotes working well.

This is a new look, not a restructure: the same pages, content, and content model.

## Goals

- Replace the type system with the IBM Plex family, with Schibsted Grotesk for sidenotes (Joe chose both from mockups).
- Post layout: drop the white card; a text column, a margin column for sidenotes, and figures that can be text-width, wide (text plus margin), or full-bleed.
- Sidenotes positioned by CSS, so they stay beside their paragraph when interactive figures change height, with no layout jump on load.
- Every existing page and component restyled to match: home, blog index, post page, resume, the two thesis posts, their React figures, CiteThis, AutoCitations, nav, and footer.

## Non-goals

- No new sections such as projects or post categories, and no change to the content collection schema.
- No copy changes (bio, post text).
- No palette change. All color tokens in `src/styles/global.css` keep their values in light and dark mode.
- No distill.pub template or web components.

## Anti-goals (failure even if it "works")

- Sidenotes that drift away from their reference, overlap each other, or jump after load.
- A page that looks like a different site. Paper, ink, rust, the dot-grid background, and the home trace figure remain.
- Fonts that flash or reflow badly on load (use `display=swap`, preconnect, and a sensible fallback stack).
- A regression in mobile layout or accessibility from commit bf01ed2 (focus states, reduced motion, tap targets).

## Decisions made with Joe

### Type (chosen from mockup B, with mockup sidenote option 3)

| Role | Font | Notes from the mockup |
|---|---|---|
| Body text in posts | IBM Plex Serif 400 | 18px, line-height 1.7 |
| Post title (h1), dek | IBM Plex Serif 500 / 400 | h1 about 42px, -0.02em tracking; dek 20px, line-height 1.45 |
| Section headings (h2/h3) in posts | IBM Plex Sans 600 | about 20px, -0.01em |
| UI: nav, buttons, segmented controls, figure titles, captions | IBM Plex Sans | |
| Kicker, metadata (date, read time), chart axis labels, code | IBM Plex Mono | kicker uppercase 11.5px, tracking 0.08em |
| Sidenotes | Schibsted Grotesk 400 | 13.5px, line-height 1.45; 12px left padding; 1.5px left rule in a light rust tint; note number in rust 600 at 11px on its own line above the text |

The reference mockups are in `.superpowers/brainstorm/71682-1796676406/content/` (`type-directions.html`, option B; `sidenotes-v2.html`, option 3). That folder is gitignored, so the table above is the record.

### Layout

- No `.post-card` wrapper. The article sits on the paper background.
- Post grid (mockup values): text column `minmax(0, 34rem)`, gap `2.75rem`, margin column `13rem`.
- Three figure widths: **text** (the text column), **wide** (text plus gap plus margin), and **full** (the viewport width, with page padding).

### Sidenotes: approach A, CSS-positioned

Chosen over B, which kept `SidenotesInit.astro` and made it re-measure on layout changes. B still has a script chasing the layout, which visibly jumps. The distill.pub template was rejected because its own fonts and styles fight the design.

- The note's content is emitted inline in the HTML immediately after its `<sup>` reference, as a `<span>`, since it lives inside a `<p>`. CSS floats it into the margin column (`float: right; clear: right;` with a negative right margin equal to the gap plus the margin width, as in Tufte CSS). Notes therefore follow their paragraph and stack instead of overlapping.
- The authoring syntax stays the same: `((N))` in text and a ` ```sidenote N ` fenced block for the content.
- Note content is markdown rendered at build time, not by client JS.
- Narrow viewports, where the margin column doesn't fit: notes are hidden until the reader taps the number, then shown inline below the line as a block. A small script, or a checkbox-and-label pattern, handles the toggle. It must work by keyboard (Enter/Space) and expose its state (`aria-expanded`).
- `SidenotesInit.astro` and the absolute-positioning/popover code are removed.
- **Long notes before wide figures (Joe's call):** wide and full blocks `clear: right`. If a note runs past its paragraph and a wide figure follows, the figure waits below the note, which leaves blank space in the text column. Joe accepted this, and keeping notes before figures short is the author's job. Existing figures stay **wide** by default.
- **What a note can contain (Claude's call):** inline content only: text, emphasis, strong, links, inline code, and later inline math. No paragraphs, lists, block code, or images. This matches the current renderer's contract. `((N))` references are supported in body paragraphs and list items. The remark plugin fails the build with a clear message on block content in a note, or on a reference in a heading, table cell, or blockquote. A future "margin figure" block can cover richer margin content; it is out of scope here.

## Proposals the builder should treat as decided (Claude's calls; Joe approved the summary)

- **Font loading:** Google Fonts. Plex Serif (400, 500, 400 italic), Plex Sans (400, 500, 600), Plex Mono (400, 500), Schibsted Grotesk (400, 600). It replaces the Newsreader link in `Layout.astro`. Update `--serif` and `--sans` in `global.css` and the `fontFamily` entries in `tailwind.config.mjs`, and add `--mono` and `--note` variables.
- **Width tokens:** post-level classes `.l-text`, `.l-wide`, `.l-full` that any block in a post can carry, plus a small `<Figure size="text|wide|full">` MDX wrapper for convenience. The existing `.figure-panel` components default to **wide**.
- **Breakpoint:** the margin column and wide figures appear only when the full grid fits with page padding, at about 900px. Below that, everything is a single column, wide and full figures fill the column, and sidenotes switch to tap-to-show.
- **Header and nav:** keep the current structure and sticky header. The logo wordmark and nav move to Plex Sans, and the logo glyph stays. The header and footer containers match the post grid's total width so the edges line up.
- **Home page:** same structure. The name moves to Plex Serif 500 and the tagline to Plex Serif. "Writing" becomes a Plex Mono kicker-style label. The post list uses Plex Serif titles and Plex Mono dates.
- **Post header:** a kicker from the first tag (Plex Mono, rust), title, dek, then a metadata row (date, reading time computed at build time, "Interactive" tag) with a hairline rule below.
- **Drop cap:** removed. It fights the cleaner technical tone.
- **Prev/next nav, CiteThis, references:** keep their structure and restyle them to the new type. The prev/next cards lose their card background and become bordered blocks on paper, consistent with the card being removed.
- **Figure chrome:** keep `.figure-panel` (light figure background, rounded, hairline border as in the mockup). Figure titles use Plex Sans 500 and captions Plex Sans 13px. Axis labels and data tables use Plex Mono.
- **Dark mode:** same tokens. The sidenote rule tint uses `color-mix(in srgb, var(--rust) 35%, transparent)` so it works in both themes.
- **Resume page:** fonts only.

## Constraints

- Astro 5, MDX, React islands, Tailwind 4 with the typography plugin, all already in use. No new runtime dependencies are needed beyond font CSS.
- No current post uses sidenotes. The builder should add one or two to an existing post temporarily, or use a test post, to verify the behavior, then remove them.
- Must build cleanly (`npm run build`) and deploy on Vercel as today.

## Left to the builder

- The exact type scale on the home, blog index, and resume pages, within the table above.
- The mechanics of the narrow-viewport toggle (checkbox pattern or a small script), within the accessibility requirements above.
- How the grid is expressed: CSS grid with named lines, or a max-width text column with negative margins for wide figures. Either is fine if the three widths and the floated sidenotes behave as specified.
- Spacing details.
