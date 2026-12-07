import { visit, SKIP } from 'unist-util-visit';
import { visitParents } from 'unist-util-visit-parents';

// Authoring syntax: ((N)) in text, and a ```sidenote N fenced block holding the note.
// Each note is emitted inline right after its reference, so CSS can float it into
// the margin beside the line it belongs to (no client-side positioning).

const SIDENOTE_REF_RE = /\(\((\d+)\)\)/g;

function attr(name, value) {
  return { type: 'mdxJsxAttribute', name, value };
}

function element(name, attributes, children) {
  return { type: 'mdxJsxTextElement', name, attributes, children, data: { _mdxExplicitJsx: true, _sidenote: true } };
}

function refNodes(num, noteChildren) {
  const n = String(num);
  const button = element('button', [
    attr('type', 'button'),
    attr('class', 'sidenote-ref'),
    attr('aria-expanded', 'false'),
    attr('aria-controls', `sidenote-${n}`),
    attr('aria-label', `Sidenote ${n}`),
  ], [{ type: 'text', value: n }]);
  const note = element('span', [
    attr('class', 'sidenote'),
    attr('id', `sidenote-${n}`),
    attr('role', 'note'),
  ], [element('span', [attr('class', 'sidenote-num')], [{ type: 'text', value: n }]), ...structuredClone(noteChildren)]);
  return [button, note];
}

export default function remarkSidenotes() {
  const processor = this;

  return (tree) => {
    // Pass 1: collect ```sidenote N blocks and remove them from the tree
    const notes = new Map();
    visit(tree, 'code', (node, index, parent) => {
      if (node.lang !== 'sidenote' || !node.meta) return;
      const num = parseInt(node.meta.trim(), 10);
      if (isNaN(num)) return;
      if (notes.has(num)) throw new Error(`Sidenote ${num} is defined more than once`);
      notes.set(num, node.value.replace(/\n$/, ''));
      parent.children.splice(index, 1);
      return [SKIP, index];
    });

    // Pass 2: find refs, check where they sit, and remember them
    const refs = [];
    const seen = new Set();
    visitParents(tree, 'text', (node, ancestors) => {
      SIDENOTE_REF_RE.lastIndex = 0;
      if (!SIDENOTE_REF_RE.test(node.value)) return;
      const parent = ancestors[ancestors.length - 1];
      const inParagraph = ancestors.some((a) => a.type === 'paragraph');
      // Between the root and the paragraph, only lists may intervene (no blockquotes, JSX, tables)
      const path = ancestors.slice(1, -1);
      const placedWell = parent.type === 'paragraph' && path.every((a) => a.type === 'list' || a.type === 'listItem');
      SIDENOTE_REF_RE.lastIndex = 0;
      for (const match of node.value.matchAll(SIDENOTE_REF_RE)) {
        if (parent.type !== 'paragraph' && inParagraph) {
          throw new Error(`Sidenote ${match[1]} must not be inside a link, emphasis or other inline element`);
        }
        if (!placedWell) throw new Error(`Sidenote ${match[1]} must be referenced from a body paragraph or list item`);
        if (seen.has(match[1])) throw new Error(`Sidenote ${match[1]} is referenced more than once`);
        seen.add(match[1]);
      }
      refs.push({ node, parent: ancestors[ancestors.length - 1] });
    });

    // Pass 3: replace each ((N)) with its button + inline note
    const parsed = new Map();
    const noteChildren = (num) => {
      if (parsed.has(num)) return parsed.get(num);
      if (!notes.has(num)) throw new Error(`Sidenote ${num} has no matching sidenote block`);
      const root = processor.parse(notes.get(num));
      if (root.children.length !== 1 || root.children[0].type !== 'paragraph') {
        throw new Error(`Sidenote ${num} must be a single line of inline content (no paragraphs, lists, code blocks or images)`);
      }
      const children = root.children[0].children;
      if (children.some((c) => c.type === 'image')) {
        throw new Error(`Sidenote ${num} must be a single line of inline content (no paragraphs, lists, code blocks or images)`);
      }
      visit(root, 'text', (t) => {
        SIDENOTE_REF_RE.lastIndex = 0;
        if (SIDENOTE_REF_RE.test(t.value)) throw new Error(`Sidenote ${num} cannot contain another sidenote reference`);
      });
      parsed.set(num, children);
      return children;
    };

    for (const { node, parent } of refs) {
      const parts = [];
      let last = 0;
      const index = parent.children.indexOf(node);
      let removeFrom = index;
      for (const match of node.value.matchAll(SIDENOTE_REF_RE)) {
        const num = parseInt(match[1], 10);
        const [button, note] = refNodes(num, noteChildren(num));
        // Glue the ref to what comes before it so the number never starts a line
        const before = node.value.slice(last, match.index);
        const word = before.match(/\S+\s*$/)?.[0];
        const prev = parent.children[index - 1];
        const anchor = (children) => parts.push(element('span', [attr('class', 'sidenote-anchor')], [...children, button]), note);
        if (word) {
          const rest = before.slice(0, before.length - word.length);
          if (rest) parts.push({ type: 'text', value: rest });
          anchor([{ type: 'text', value: word }]);
        } else if (last === 0 && prev && prev.type !== 'text' && !prev.data?._sidenote) {
          // The ref follows inline formatting (bold, link, code): take that element into the anchor
          removeFrom = index - 1;
          anchor(before ? [prev, { type: 'text', value: before }] : [prev]);
        } else {
          if (before) parts.push({ type: 'text', value: before });
          parts.push(button, note);
        }
        last = match.index + match[0].length;
      }
      if (last < node.value.length) parts.push({ type: 'text', value: node.value.slice(last) });
      parent.children.splice(removeFrom, index - removeFrom + 1, ...parts);
    }
  };
}
