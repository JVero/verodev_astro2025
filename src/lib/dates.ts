// Frontmatter dates parse as UTC midnight; format in UTC so they don't shift a day.
export function formatDate(date: Date) {
  return date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function isoDate(date: Date) {
  return date.toISOString().split('T')[0];
}
