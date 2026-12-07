const WORDS_PER_MINUTE = 230;

/** Whole minutes to read an MDX body, ignoring import lines and JSX tags. Minimum 1. */
export function readingTime(text: string): number {
  const prose = text
    .replace(/^import .*$/gm, '')
    .replace(/<[^>]*>/g, ' ');
  const words = prose.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}
