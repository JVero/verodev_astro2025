import { useEffect, useState } from 'react';

// Canvas can't read CSS variables, so components pull the current theme's
// colors from :root and redraw when the theme changes.
const NAMES = ['paper', 'card', 'figure', 'rule', 'rule-med', 'ink', 'ink-mid', 'ink-muted', 'rust', 'rust-deep', 'on-rust'];

const camel = (name) => name.replace(/-(\w)/g, (_, ch) => ch.toUpperCase());

export function isDarkTheme() {
  const chosen = document.documentElement.dataset.theme;
  if (chosen) return chosen === 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

// Calls back when the system theme changes or the reader picks one
export function onThemeChange(callback) {
  const query = window.matchMedia('(prefers-color-scheme: dark)');
  const observer = new MutationObserver(callback);
  query.addEventListener('change', callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => {
    query.removeEventListener('change', callback);
    observer.disconnect();
  };
}

export function readThemeColors() {
  const styles = getComputedStyle(document.documentElement);
  const colors = { dark: isDarkTheme() };
  for (const name of NAMES) colors[camel(name)] = styles.getPropertyValue(`--${name}`).trim();
  return colors;
}

export function useThemeColors() {
  const [colors, setColors] = useState(null);

  useEffect(() => {
    const update = () => setColors(readThemeColors());
    update();
    return onThemeChange(update);
  }, []);

  return colors;
}

// Size a canvas's backing store for the screen's pixel density and return a
// context that draws in CSS pixels.
export function prepareCanvas(canvas, width, height) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== width * ratio) canvas.width = width * ratio;
  if (canvas.height !== height * ratio) canvas.height = height * ratio;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return ctx;
}

// When a chart is shown smaller than its drawing size, scale text and markers
// up so they stay legible (capped so labels still fit their margins).
export function labelScale(canvas, drawingWidth, max = 1.7) {
  const shown = canvas.clientWidth || drawingWidth;
  return Math.min(max, Math.max(1, drawingWidth / shown));
}
