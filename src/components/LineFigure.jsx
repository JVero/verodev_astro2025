import React, { useEffect, useId, useRef, useState } from 'react';
import figures from '../data/addition-steering-lines.json';
import './steering-colors.css';
import './LineFigure.css';

// Percent of answers right (or fixed) against push strength, in side-by-side panels.
// Either one line per layer, light to dark, or the steering vector over random directions.

const LAYERS = [14, 15, 16, 17, 18, 19, 20, 21, 22];
const TOP = 8;
const LEFT = 34;
const layerColor = (l) => `color-mix(in oklab, var(--ramp-late) ${Math.round(((l - 14) / 8) * 100)}%, var(--ramp-early))`;
const nearest = (values, v) => values.reduce((best, x, i) => (Math.abs(x - v) < Math.abs(values[best] - v) ? i : best), 0);
const valueAt = (line, a) => line.y[nearest(line.x, a)];
const signed = (a) => (a < 0 ? `−${-a}` : `${a}`);
const isByLayer = (panel) => panel.lines[0].layer !== undefined;
const gridOf = (panel) => panel.lines[panel.lines.length - 1].x; // the finest steps of α in the panel

// What a panel shows at the cursor: its main line, that line's value, and the spread of the random directions
function readPanel(panel, { a, layer }) {
  const line = panel.lines.find((l) => (isByLayer(panel) ? l.layer === layer : l.w));
  const random = panel.lines.filter((l) => l.random).map((l) => Math.round(valueAt(l, a)));
  const [low, high] = [Math.min(...random), Math.max(...random)];
  return { line, value: valueAt(line, a), random: random.length ? `${low === high ? '' : `${low} to `}${high}%` : null };
}

// The same reading as a sentence, for screen readers
const describe = (panels, cursor) => [
  `α = ${signed(cursor.a)}${cursor.layer === null ? '' : `, layer ${cursor.layer}`}`,
  ...panels.map((panel) => {
    const { value, random } = readPanel(panel, cursor);
    return `${panel.row ? `${panel.row}, ` : ''}${panel.title}: ${Math.round(value)}%${random ? `, random directions ${random}` : ''}`;
  }),
].join('. ');

function Panel({ panel, width, height, cursor, setCursor, focus }) {
  const w = width - LEFT - 6;
  const h = height - TOP - 22;
  const x = (a) => LEFT + ((a + 1) / 2) * w;
  const y = (v) => TOP + (1 - v / 100) * h;
  const byLayer = isByLayer(panel);
  const grid = gridOf(panel);
  const active = cursor !== null;

  const point = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const a = grid[nearest(grid, ((e.clientX - box.left - LEFT) / w) * 2 - 1)];
    const v = (1 - (e.clientY - box.top - TOP) / h) * 100;
    const layer = byLayer ? panel.lines[nearest(panel.lines.map((l) => valueAt(l, a)), v)].layer : null;
    setCursor({ a, layer });
  };
  const { line, value, random } = active ? readPanel(panel, cursor) : {};
  const flip = active && x(cursor.a) + 50 > width; // no room for the label on the right

  return (
    <div className="line-panel">
      <p>{panel.row && <b>{panel.row}</b>}{panel.row
        ? (random ? `Random: ${random}` : panel.title)
        : <b>{panel.title}</b>}</p>
      <svg height={height} aria-hidden="true" onPointerMove={point} onPointerDown={point}
          onPointerLeave={(e) => { if (e.pointerType === 'mouse') setCursor(null); }}>
          {[0, 50, 100].map((v) => (
            <g key={v}>
              <line x1={LEFT} x2={LEFT + w} y1={y(v)} y2={y(v)} stroke={v ? 'var(--rule-med)' : 'var(--ink-muted)'} strokeWidth={v ? 1 : 0.75} />
              <text x={LEFT - 6} y={y(v) + 4} textAnchor="end">{v}</text>
            </g>
          ))}
          <line x1={x(0)} x2={x(0)} y1={TOP} y2={TOP + h} stroke="var(--rule-med)" />
          {(width < 220 ? [-1, 0, 1] : [-1, -0.5, 0, 0.5, 1]).map((a) => (
            <text key={a} x={x(a)} y={TOP + h + 16} textAnchor={a === 1 ? 'end' : a === -1 ? 'start' : 'middle'}>{signed(a)}</text>
          ))}
          {active && <line x1={x(cursor.a)} x2={x(cursor.a)} y1={TOP} y2={TOP + h} stroke="var(--ink-muted)" />}
          {panel.lines.map((l, i) => (
            <path key={i} d={l.x.map((a, j) => `${j ? 'L' : 'M'}${x(a).toFixed(1)} ${y(l.y[j]).toFixed(1)}`).join('')}
              stroke={l.w ? 'var(--right)' : l.random ? 'var(--backdrop)' : layerColor(l.layer)}
              strokeWidth={l.random ? 1 : l.w || focus === l.layer ? 2.5 : 1.75}
              opacity={byLayer && focus !== null && focus !== l.layer ? 0.22 : 1} />
          ))}
          {line && (
            <>
              <circle cx={x(cursor.a)} cy={y(value)} r={4.5} stroke="var(--paper)" strokeWidth={2}
                fill={byLayer ? layerColor(line.layer) : 'var(--right)'} />
              <text className="line-value" x={x(cursor.a) + (flip ? -9 : 9)} y={y(value) + (value > 85 ? 18 : -8)}
                textAnchor={flip ? 'end' : 'start'}>{Math.round(value)}%</text>
            </>
          )}
      </svg>
    </div>
  );
}

export default function LineFigure({ id, label }) {
  const { y, panels } = figures[id];
  const box = useRef(null);
  const hint = useId();
  const [width, setWidth] = useState(796);
  const [cursor, setCursor] = useState(null); // { a, layer }, shared by all panels
  const [picked, setPicked] = useState(null); // layer hovered in the key

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  const small = width < 520;
  const panelWidth = (width - (small ? 8 : 16)) / 2;
  const height = small ? 150 : panels.length > 2 ? 190 : 250;
  const byLayer = isByLayer(panels[0]);
  const grid = gridOf(panels[0]);
  const start = { a: 0, layer: byLayer ? LAYERS[0] : null }; // where the keyboard begins
  const at = cursor ?? start;

  // Left and right change α; up and down change the layer, where there is one
  const onKeyDown = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') {
      setCursor(null);
      return;
    }
    const i = nearest(grid, at.a);
    const a = { ArrowLeft: grid[i - 1], ArrowRight: grid[i + 1], Home: grid[0], End: grid[grid.length - 1] };
    const layer = byLayer ? { ArrowUp: at.layer + 1, ArrowDown: at.layer - 1 } : {};
    if (!(e.key in a) && !(e.key in layer)) return;
    e.preventDefault();
    setCursor({
      a: a[e.key] ?? at.a,
      layer: LAYERS.includes(layer[e.key]) ? layer[e.key] : at.layer,
    });
  };

  return (
    <div className="line-figure not-prose">
      <p className="sr-only">{label}</p>
      <div className="line-bar">
        <span>{cursor ? <>At α = {signed(cursor.a)}{byLayer && `, layer ${cursor.layer}`}</> : `${y} (%) against push strength α`}</span>
        {byLayer ? (
          <span className="line-key"><span>
            Layer 14
            <span className="line-ramp" onPointerLeave={() => setPicked(null)}>
              {LAYERS.map((l) => <i key={l} title={`Layer ${l}`} style={{ background: layerColor(l) }} onPointerEnter={() => setPicked(l)} />)}
            </span>
            22
          </span></span>
        ) : (
          <span className="line-key">
            <span><i style={{ background: 'var(--right)' }} />Steering vector ŵ</span>
            <span><i style={{ background: 'var(--backdrop)' }} />8 random directions</span>
          </span>
        )}
      </div>
      {/* Pressing with a mouse or finger doesn't take focus, so the arrow keys still scroll the page afterwards */}
      <div className="line-panels" ref={box} tabIndex={0} role="slider" aria-label={`${y}, by push strength α`}
        aria-describedby={hint} aria-valuemin={grid[0]} aria-valuemax={grid[grid.length - 1]} aria-valuenow={at.a}
        aria-valuetext={describe(panels, at)} onMouseDown={(e) => e.preventDefault()}
        onFocus={() => setCursor((c) => c ?? start)} onBlur={() => setCursor(null)} onKeyDown={onKeyDown}>
        {panels.map((panel, i) => (
          <Panel key={i} panel={panel} width={panelWidth} height={height}
            cursor={cursor} setCursor={setCursor}
            focus={picked ?? cursor?.layer ?? null} />
        ))}
      </div>
      <p className="line-hint" id={hint}>
        Hover or tap to read values.
        <span className="line-keys"> Arrow keys work too{byLayer && ': ← → for α, ↑ ↓ for the layer'}.</span>
      </p>
    </div>
  );
}
