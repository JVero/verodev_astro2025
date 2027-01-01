import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import data from '../data/addition-steering.json';
import './steering-colors.css';
import './FixWindows.css';

// One row per sum the model got too low, colored by its answer as the push grows.
// Hover shows the answer; clicking a row graphs it against alpha, sharing the rows' x axis.

const { alphas, pairs, answers } = data;
const truth = pairs.map(([x, y]) => x + y);
const carries = ([x, y]) => (x % 10) + (y % 10) >= 10;
const GROUPS = [
  { name: 'Ones digits carry, like 46 + 44', rows: pairs.flatMap((p, k) => (carries(p) ? [k] : [])) },
  { name: 'No carry, like 11 + 82', rows: pairs.flatMap((p, k) => (carries(p) ? [] : [k])) },
];
const FIRST_OPEN = pairs.findIndex(([x, y]) => x === 46 && y === 44);
const COLORS = ['var(--low)', 'var(--right)', 'var(--high)'];
const TOO_HIGH = 2; // striped as well as colored
const LEFT = 66;
const GRAPH = 196;
const N = alphas.length;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const state = (answer, k) => Math.sign(answer - truth[k]) + 1;

// Runs of equal values: [{ value, from, to }]
const runs = (values) => values.reduce((out, value, j) => {
  const last = out[out.length - 1];
  if (last && last.value === value) last.to = j;
  else out.push({ value, from: j, to: j });
  return out;
}, []);

function layout(open, rowHeight) {
  let y = 0;
  const heads = [];
  const rows = [];
  let graphTop = null;
  for (const group of GROUPS) {
    heads.push({ ...group, y: y + 14 });
    y += 22;
    for (const k of group.rows) {
      rows.push({ k, y });
      y += rowHeight;
      if (k === open) {
        graphTop = y;
        y += GRAPH;
      }
    }
    y += 8;
  }
  return { heads, rows, graphTop, bottom: y };
}

function Graph({ k, top, width, cell, layer, compare, hover }) {
  const right = truth[k];
  const own = answers[layer][k];
  const other = compare ? answers[compare][k] : [];
  const low = Math.min(right, ...own, ...other);
  const high = Math.max(right, ...own, ...other);
  const y = (v) => top + GRAPH - 20 - ((v - low) / (high - low)) * (GRAPH - 64);
  const x = (j) => LEFT + j * cell;
  const path = (values) => values.map((v, j) => `${j ? 'L' : 'M'}${x(j)} ${y(v)}H${x(j + 1)}`).join('');
  const steps = runs(own);
  return (
    <g>
      <rect x={0} y={top + 2} width={width} height={GRAPH - 6} rx={6} fill="var(--card)" />
      {steps.filter((s) => s.value === right).map((s) => (
        <rect key={s.from} x={x(s.from)} y={top + 2} width={(s.to - s.from + 1) * cell} height={GRAPH - 6} fill="var(--sweet)" />
      ))}
      <line x1={LEFT} x2={x(N)} y1={y(right)} y2={y(right)} stroke="var(--right)" strokeWidth={1.5} strokeDasharray="2 4" />
      <text className="fix-on" x={LEFT - 6} y={y(right) + 4} textAnchor="end">Right: {right}</text>
      <text className="fix-head" x={LEFT + 4} y={top + 20}>
        {`${pairs[k].join(' + ')} at layer ${layer}${own.includes(right) ? '' : ': never right'}`}
      </text>
      {compare && (
        <>
          <path d={path(other)} fill="none" stroke="var(--ink-muted)" strokeWidth={1.5} strokeDasharray="6 4" />
          <line x1={x(N) - 82} x2={x(N) - 56} y1={top + 16} y2={top + 16} stroke="var(--ink-muted)" strokeWidth={1.5} strokeDasharray="6 4" />
          <text x={x(N) - 4} y={top + 20} textAnchor="end">Layer {compare}</text>
        </>
      )}
      <path d={path(own)} fill="none" stroke="var(--ink-muted)" strokeWidth={1} opacity={0.6} />
      {steps.map((s) => (
        <g key={s.from}>
          <line x1={x(s.from)} x2={x(s.to + 1)} y1={y(s.value)} y2={y(s.value)} strokeWidth={3.5} strokeLinecap="round"
            stroke={['var(--ink-muted)', 'var(--right)', 'var(--high)'][state(s.value, k)]} />
          {/* Above its step, or below where the dotted line would run through it */}
          <text className="fix-on" x={x(s.from) + 4}
            y={y(s.value) + (s.value < right && y(s.value) - y(right) < 22 ? 16 : -7)}>{s.value}</text>
        </g>
      ))}
      {hover !== null && (
        <circle cx={x(hover + 0.5)} cy={y(own[hover])} r={5} fill="var(--ink)" stroke="var(--card)" strokeWidth={2} />
      )}
    </g>
  );
}

export default function FixWindows({ layer, compare }) {
  const plot = useRef(null);
  const stripes = useId();
  const pressed = useRef(null); // { k, top }: the row just pressed, and where it was on screen
  const [width, setWidth] = useState(748);
  const [open, setOpen] = useState(FIRST_OPEN);
  const [cursor, setCursor] = useState(null); // { k, j }

  // Draw in real pixels, so labels stay readable on a phone
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(plot.current);
    return () => observer.disconnect();
  }, []);

  const rowHeight = width < 520 ? 16 : 12;
  const cell = (width - LEFT - 2) / N;
  const { heads, rows, graphTop, bottom } = useMemo(() => layout(open, rowHeight), [open, rowHeight]);
  const own = answers[layer];

  const rowAt = (e) => {
    const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
    return rows.find((r) => y >= r.y && y < r.y + rowHeight);
  };
  const point = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const y = e.clientY - box.top;
    const inGraph = graphTop !== null && y >= graphTop && y < graphTop + GRAPH;
    const k = inGraph ? open : rowAt(e)?.k;
    const j = clamp(Math.floor((e.clientX - box.left - LEFT) / cell), 0, N - 1);
    setCursor(k === undefined ? null : { k, j });
  };
  const rowTop = (k) => plot.current.getBoundingClientRect().top + rows.find((r) => r.k === k).y;
  const toggle = (k) => {
    pressed.current = { k, top: rowTop(k) };
    setOpen(open === k ? null : k);
  };
  // Closing a graph higher up pulls the pressed row up with it. Scroll by the same amount, so it stays put.
  useLayoutEffect(() => {
    if (!pressed.current) return;
    const { k, top } = pressed.current;
    pressed.current = null;
    window.scrollBy({ top: rowTop(k) - top, behavior: 'instant' });
  }, [open]);
  const onKeyDown = (e) => {
    if (e.key === 'Escape') return setCursor(null);
    if (e.key === 'Enter' && cursor) {
      e.preventDefault();
      return toggle(cursor.k);
    }
    const move = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
    if (!move) return undefined;
    e.preventDefault();
    if (!cursor) return setCursor({ k: rows[0].k, j: 0 });
    const r = clamp(rows.findIndex((row) => row.k === cursor.k) + move[0], 0, rows.length - 1);
    return setCursor({ k: rows[r].k, j: clamp(cursor.j + move[1], 0, N - 1) });
  };

  const row = cursor && rows.find((r) => r.k === cursor.k);
  const said = cursor && own[cursor.k][cursor.j];
  const off = cursor && said - truth[cursor.k];
  const at = cursor && alphas[cursor.j];
  const cursorX = cursor && LEFT + cursor.j * cell;
  const showTip = cursor && cursor.k !== open; // an open graph already shows the answer

  return (
    <div className="fix-windows not-prose">
      <div className="fix-bar">
        <span>Hover to see what the model says. Click a row to graph it.</span>
        <span className="fix-key">
          {['Too low', 'Right', 'Too high'].map((name, i) => (
            <span key={name}><i className={i === TOO_HIGH ? 'striped' : undefined} style={{ backgroundColor: COLORS[i] }} />{name}</span>
          ))}
        </span>
      </div>
      <div className="fix-plot" ref={plot}>
        <svg height={bottom + 38} tabIndex={0} role="img"
          aria-label={`Layer ${layer}: whether each of ${pairs.length} sums is too low, right or too high as the push gets stronger. Use the arrow keys to move between cells and Enter to graph a row, or open the table below.`}
          onPointerMove={point} onPointerDown={point} onClick={(e) => { const hit = rowAt(e); if (hit) toggle(hit.k); }}
          onPointerLeave={(e) => { if (e.pointerType === 'mouse') setCursor(null); }} onBlur={() => setCursor(null)} onKeyDown={onKeyDown}>
          <defs>
            <pattern id={stripes} width={6} height={6} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width={6} height={6} fill={COLORS[TOO_HIGH]} />
              <rect width={1.5} height={6} fill="var(--stripe)" />
            </pattern>
          </defs>
          {heads.map((h) => (
            <g key={h.name}>
              <text className="fix-head" x={width < 520 ? 0 : LEFT} y={h.y}>{h.name}</text>
              <text x={width - 2} y={h.y} textAnchor="end">
                {cursor
                  ? `${h.rows.filter((k) => own[k][cursor.j] === truth[k]).length} of ${h.rows.length} right${width < 520 ? '' : ` at α = ${at}`}`
                  : `${h.rows.length} sums`}
              </text>
            </g>
          ))}
          {rows.map(({ k, y }) => (
            <g key={k}>
              <text className={cursor?.k === k ? 'fix-pair fix-on' : 'fix-pair'} x={LEFT - 6} y={y + rowHeight / 2 + 3} textAnchor="end">
                {pairs[k].join(' + ')}
              </text>
              {runs(own[k].map((v) => state(v, k))).map((s) => (
                <rect key={s.from} x={LEFT + s.from * cell} y={y} width={(s.to - s.from + 1) * cell} height={rowHeight - 1.5}
                  fill={s.value === TOO_HIGH ? `url(#${stripes})` : COLORS[s.value]} />
              ))}
            </g>
          ))}
          {graphTop !== null && (
            <Graph k={open} top={graphTop} width={width} cell={cell} layer={layer} compare={compare}
              hover={cursor?.k === open ? cursor.j : null} />
          )}
          {alphas.map((a, j) => j % 5 === 0 && (
            <text key={a} x={LEFT + (j + 0.5) * cell} y={bottom + 12} textAnchor="middle">{a}</text>
          ))}
          <text x={(LEFT + width) / 2} y={bottom + 31} textAnchor="middle">Push strength (α)</text>
          {row && (
            <rect x={cursorX} y={row.y - 1} width={cell} height={rowHeight + 0.5} fill="none" stroke="var(--ink)" strokeWidth={2} />
          )}
        </svg>
        {showTip && (
          <div className="fix-tip" role="status" style={{
            top: clamp(row.y + rowHeight / 2, 60, bottom - 30),
            transform: 'translateY(-50%)',
            ...(cursorX > width / 2 ? { right: width - cursorX + 12 } : { left: cursorX + cell + 12 }),
          }}>
            {`${pairs[cursor.k].join(' + ')} = ${truth[cursor.k]}`}
            <strong>Model says {said}</strong>
            {(off ? `${Math.abs(off)} too ${off > 0 ? 'high' : 'low'}` : 'Right') + (at ? ` at α = ${at}` : ' with no push')}
            <div>
              {runs(own[cursor.k]).map((s, i) => (
                <React.Fragment key={s.from}>
                  {i > 0 && ' → '}
                  {cursor.j >= s.from && cursor.j <= s.to ? <b>{s.value}</b> : s.value}
                </React.Fragment>
              ))}
            </div>
          </div>
        )}
      </div>
      <details>
        <summary>Show as a table</summary>
        <div className="fix-table">
          <table className="data-table">
            <thead><tr><th scope="col">Sum</th><th scope="col">Right answer</th><th scope="col">Answers as the push grows (first α)</th></tr></thead>
            <tbody>
              {pairs.map((p, k) => (
                <tr key={k}>
                  <td>{p.join(' + ')}</td>
                  <td>{truth[k]}</td>
                  <td>{runs(own[k]).map((s) => `${s.value} (${alphas[s.from]})`).join(' → ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
