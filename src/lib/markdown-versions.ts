// Posts with a Markdown version, served at /blog/<slug>.md for LLMs and anyone who wants plain text
const files = import.meta.glob<string>('../markdown/*.md', { query: '?raw', import: 'default', eager: true });

export const markdownVersions: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, text]) => [path.split('/').pop()!.replace(/\.md$/, ''), text]),
);
