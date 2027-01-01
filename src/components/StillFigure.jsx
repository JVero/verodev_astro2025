import React, { useEffect, useRef, useState } from 'react';
import data from '../data/addition-steering-stills.json';
import Segmented from './Segmented';
import './steering-colors.css';
import './LineFigure.css';
import './StillFigure.css';

// The charts that don't need hovering (one has a toggle). Mistakes are rust; right answers and the probe are blue.

const LEFT = 34;
const range = (n, from = 0) => Array.from({ length: n }, (_, i) => i + from);
const minus = (v) => (v < 0 ? `−${-v}` : `${v}`);

// Gridlines, tick labels and axis names around a plot area
function Axes({ x, y, xs, ys, w, h, left = LEFT, xName, format = minus, grid = true }) {
  return (
    <g>
      {ys.map((v) => (
        <g key={v}>
          {grid && <line x1={left} x2={left + w} y1={y(v)} y2={y(v)} stroke="var(--rule-med)" />}
          <text x={left - 6} y={y(v) + 4} textAnchor="end">{format(v)}</text>
        </g>
      ))}
      {xs.map((v) => <text key={v} x={x(v)} y={h + 24} textAnchor="middle">{v}</text>)}
      {xName && <text x={left + w / 2} y={h + 43} textAnchor="middle">{xName}</text>}
    </g>
  );
}

function PairMap({ pairs, width }) {
  const s = width - LEFT - 4;
  const x = (v) => LEFT + ((v - 9.5) / 90) * s;
  const y = (v) => 8 + s - ((v - 9.5) / 90) * s;
  const cell = s / 90;
  return (
    <svg height={s + 52} aria-hidden="true">
      <Axes x={x} y={y} xs={[10, 30, 50, 70, 90]} ys={[10, 30, 50, 70, 90]} w={s} h={s} xName="X" />
      <text x={2} y={14}>Y</text>
      {pairs.map(([a, b]) => (
        <rect key={`${a}-${b}`} x={x(a - 0.5)} y={y(b + 0.5)} width={Math.max(cell, 2.2)} height={Math.max(cell, 2.2)} fill="var(--high)" />
      ))}
    </svg>
  );
}

function Bars({ values, width, height, top, ticks, x0 = 0, step = 1, xs, format, gap = 2, mark }) {
  const w = width - LEFT - 4;
  const h = height;
  const x = (v) => LEFT + ((v - x0) / (values.length * step)) * w;
  const y = (v) => 8 + (1 - v / top) * h;
  const bar = w / values.length - gap;
  const r = Math.min(3, bar / 3);
  return (
    <svg height={h + 32} aria-hidden="true">
      <Axes x={(v) => (mark ? x(v) : x(v + 0.5))} y={y} xs={xs} ys={ticks} w={w} h={h} format={format} />
      {values.map((v, i) => v > 0 && (
        <path key={i} fill="var(--high)"
          d={`M${x(x0 + i * step) + gap / 2} ${y(0)}V${Math.min(y(v) + r, y(0))}q0 ${-r} ${r} ${-r}h${bar - 2 * r}q${r} 0 ${r} ${r}V${y(0)}Z`} />
      ))}
      <line x1={LEFT} x2={LEFT + w} y1={y(0)} y2={y(0)} stroke="var(--ink-muted)" strokeWidth={0.75} />
      {mark && <line x1={x(mark)} x2={x(mark)} y1={8} y2={y(0)} stroke="var(--ink-muted)" strokeDasharray="4 4" />}
    </svg>
  );
}

// Square grid with its number in every cell. Darker means more.
function Grid({ rows, labels, width, shade, show, color, on, xName, yName, flip }) {
  const left = 40;
  const s = Math.min(width - left - 2, 460);
  const n = labels.length;
  const c = s / n;
  const rowY = (i) => 8 + (flip ? n - 1 - i : i) * c;
  return (
    <svg height={s + 52} aria-hidden="true">
      <text x={-(8 + s / 2)} y={11} transform="rotate(-90)" textAnchor="middle">{yName}</text>
      <Axes x={(v) => left + (labels.indexOf(v) + 0.5) * c} y={(v) => rowY(labels.indexOf(v)) + c / 2}
        xs={labels} ys={labels} w={s} h={s} left={left} xName={xName} grid={false} />
      {rows.map((row, i) => row.map((v, j) => {
        const p = shade(v);
        return (
          <g key={`${i}-${j}`}>
            <rect x={left + j * c + 1} y={rowY(i) + 1} width={c - 2} height={c - 2} rx={3}
              fill={p === null ? 'var(--rule)' : `color-mix(in oklab, var(${color}) ${p}%, var(--card))`} />
            {p !== null && (
              <text className={`cell ${p > 70 ? on : ''}`} x={left + (j + 0.5) * c} y={rowY(i) + c / 2 + 4} textAnchor="middle"
                style={{ fontSize: Math.min(12, c * 0.38) }}>{show(v, i, j)}</text>
            )}
          </g>
        );
      }))}
    </svg>
  );
}

function Probe({ width }) {
  const w = width - LEFT - 10;
  const h = 230;
  const x = (l) => LEFT + 6 + (l / 23) * (w - 6);
  const y = (v) => 8 + ((1 - v) / 0.45) * h;
  return (
    <svg height={h + 52} aria-hidden="true">
      <Axes x={x} y={y} xs={[0, 5, 10, 15, 20]} ys={[0.6, 0.7, 0.8, 0.9, 1]} w={w} h={h} xName="Layer" format={(v) => v.toFixed(1)} />
      <line x1={LEFT} x2={LEFT + w} y1={y(0.6)} y2={y(0.6)} stroke="var(--ink-muted)" strokeDasharray="4 4" />
      {data.probe.map(([, low, high], l) => (
        <line key={l} x1={x(l)} x2={x(l)} y1={y(low)} y2={y(high)} stroke="var(--right)" strokeWidth={1.5} opacity={0.55} />
      ))}
      <path d={data.probe.map(([v], l) => `${l ? 'L' : 'M'}${x(l).toFixed(1)} ${y(v).toFixed(1)}`).join('')}
        fill="none" stroke="var(--right)" strokeWidth={2} strokeLinejoin="round" />
      {data.probe.map(([v], l) => <circle key={l} cx={x(l)} cy={y(v)} r={3} fill="var(--right)" />)}
    </svg>
  );
}

function Decisions({ points, width, height }) {
  const w = width - LEFT - 6;
  const x = (v) => LEFT + ((v - 15) / 190) * w;
  const y = (v) => 8 + ((3.2 - v) / 6.4) * height;
  const dots = ([sums, scores]) => sums.map((s, i) => `M${x(s).toFixed(1)} ${y(scores[i]).toFixed(1)}h0`).join('');
  const size = width < 250 ? 2.6 : 4;
  return (
    <svg height={height + 32} aria-hidden="true">
      <Axes x={x} y={y} xs={width < 250 ? [50, 100, 150] : [50, 100, 150, 200]} ys={[-2, 0, 2]} w={w} h={height} />
      <line x1={x(100)} x2={x(100)} y1={8} y2={8 + height} stroke="var(--ink-muted)" strokeDasharray="4 4" />
      <path d={dots(points.right)} stroke="var(--right)" strokeWidth={size} strokeLinecap="round" style={{ opacity: 'var(--right-dots)' }} />
      <path d={dots(points.wrong)} stroke="var(--high)" strokeWidth={size} strokeLinecap="round" />
    </svg>
  );
}

const most = Math.max(...data.digits.flat());
const flipped = data.digits[0].map((_, out) => data.digits.map((row) => row[out])); // rows: output, columns: true

const KINDS = {
  map: {
    panels: (w) => ['X + Y < 100 errors tend to localize along diagonals', 'X + Y ≥ 100 errors have non-diagonal issues more commonly than < 100']
      .map((title, i) => ({ title, plot: <PairMap pairs={data.pairs[i]} width={w} /> })),
  },
  ones: {
    note: 'Wrong answers, by the ones value of the true sum',
    panels: (w) => ['True Sum < 100', 'True Sum ≥ 100'].map((title, i) => ({
      title, plot: <Bars values={data.ones[i]} width={w} height={170} top={56} ticks={[0, 25, 50]} xs={range(10)} />,
    })),
  },
  rate: {
    note: 'Error rate, by true sum',
    panels: (w) => [{
      title: 'Error rate jumps just below 100',
      plot: <Bars values={data.rate} width={w} height={220} top={0.16} ticks={[0, 0.05, 0.1, 0.15]} x0={20} step={10}
        xs={[50, 100, 150]} format={(v) => `${Math.round(v * 100)}%`} mark={100} />,
    }],
  },
  digits: {
    note: 'Wrong answers, by first digit (color on a log scale)',
    panels: (w) => [{
      plot: <Grid rows={flipped} labels={range(9, 1)} width={w} flip color="--rust" on="on-rust" xName="True first digit" yName="Output first digit"
        shade={(v) => (v ? Math.round(14 + (86 * Math.log(v)) / Math.log(most)) : null)} show={(v) => v} />,
    }],
  },
  probe: {
    note: 'Linear probe score',
    panels: (w) => [{ title: 'As you get further into a model, the information increases', plot: <Probe width={w} /> }],
  },
  decisions: {
    note: 'Decision function score, by true sum',
    key: [['Correct output', 'var(--right)'], ['Incorrect output', 'var(--high)']],
    panels: (w) => data.decisions.map((points) => ({
      title: `Layer ${points.layer}`, plot: <Decisions points={points} width={w} height={w < 250 ? 130 : 190} />,
    })),
  },
  cosines: {
    // Both views share the cosine's colors, so darker always means closer in direction
    views: [{ value: 'cosine', label: 'Cosine similarity' }, { value: 'angle', label: 'Angle' }],
    panels: (w, view) => [{
      title: `${view === 'angle' ? 'Angle' : 'Cosine similarity'} between layer probes`,
      plot: <Grid rows={data.cosines} labels={range(9, 14)} width={w} color="--right" on="on-right" xName="Probe layer" yName="Probe layer"
        shade={(v) => Math.round(v * 100)} show={(v, i, j) => (view === 'angle' ? `${Math.round(data.angles[i][j])}°` : v.toFixed(2))} />,
    }],
  },
};

export default function StillFigure({ kind, label }) {
  const { note, key, views, panels } = KINDS[kind];
  const [view, setView] = useState(views?.[0].value);
  const two = ['map', 'ones', 'decisions'].includes(kind);
  const box = useRef(null);
  const [width, setWidth] = useState(two ? 796 : 544);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  const each = two ? (width - (width < 520 ? 8 : 16)) / 2 : width;
  return (
    <div className="line-figure still not-prose">
      {(note || key) && (
        <div className="line-bar">
          <span>{note}</span>
          {key && <span className="line-key">{key.map(([name, color]) => <span key={name}><i className="dot" style={{ background: color }} />{name}</span>)}</span>}
        </div>
      )}
      <div className={`still-panels${two ? ' two' : ''}`} ref={box} role="img"
        aria-label={view === 'angle' ? `Shown as angles, where 90° is a cosine of 0. ${label}` : label}>
        {panels(each, view).map(({ title, plot }, i) => (
          <div className="still-panel" key={i}>{title && <p>{title}</p>}{plot}</div>
        ))}
      </div>
      {/* Below the chart, so a hand on the toggle doesn't cover it */}
      {views && <div className="still-views"><Segmented label="Show as" options={views} value={view} onChange={setView} /></div>}
    </div>
  );
}
