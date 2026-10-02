import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useThemeColors, prepareCanvas, labelScale } from '../lib/theme';
import Segmented from './Segmented';

// ============ Utility Functions ============

const computeVelocities = (stroke) => {
  if (!stroke || stroke.length < 2) return [];
  const velocities = [];
  for (let i = 1; i < stroke.length; i++) {
    const dx = stroke[i].x - stroke[i - 1].x;
    const dy = stroke[i].y - stroke[i - 1].y;
    const dt = (stroke[i].timestamp - stroke[i - 1].timestamp) / 1000;
    if (dt <= 0) continue;
    const v = Math.sqrt((dx / dt) ** 2 + (dy / dt) ** 2);
    velocities.push({
      v,
      t: stroke[i].timestamp,
      normalizedT: i / (stroke.length - 1),
    });
  }
  return velocities;
};

const smoothArray = (values, windowSize = 5) => {
  if (values.length === 0) return [];
  return values.map((_, i) => {
    const half = Math.floor(windowSize / 2);
    const start = Math.max(0, i - half);
    const end = Math.min(values.length, i + half + 1);
    const slice = values.slice(start, end);
    return slice.reduce((a, b) => a + b, 0) / slice.length;
  });
};

const getPeakIndex = (arr) => {
  if (arr.length === 0) return 0;
  return arr.reduce((maxIdx, v, idx) => v > arr[maxIdx] ? idx : maxIdx, 0);
};

// ============ Shared Hook ============

const useThesisData = () => {
  const [data, setData] = useState(null);

  useEffect(() => {
    const update = () => {
      if (typeof window !== 'undefined' && window.__thesisData) {
        setData({ ...window.__thesisData });
      }
    };

    update();
    window.addEventListener('thesis-data-update', update);
    return () => window.removeEventListener('thesis-data-update', update);
  }, []);

  return data;
};

// ============ Shared Styles ============

const canvasStyle = (w, h) => ({ display: 'block', width: '100%', height: 'auto', aspectRatio: `${w} / ${h}` });
const chartFrame = { borderRadius: 8, overflow: 'hidden', boxShadow: 'inset 0 0 0 1px var(--rule)', background: 'var(--card)', marginBottom: 12 };

// ============ Condition Selector ============

const CONDITION_LABELS = { numbers: 'Numbers', alternating: 'Alternating' };

const ConditionSelector = ({ data, selected, onChange }) => {
  const conditions = Object.keys(data).filter(k => data[k]?.trajectoryData);
  if (conditions.length <= 1) return null;
  return (
    <div className="figure-toolbar" style={{ justifyContent: 'flex-start' }}>
      <Segmented
        label="Condition"
        options={conditions.map(c => ({ value: c, label: CONDITION_LABELS[c] || c }))}
        value={selected}
        onChange={onChange}
      />
    </div>
  );
};

// Round axis ticks to 1, 2, 2.5 or 5 times a power of ten
const niceStep = (range, count) => {
  const raw = range / count;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].find(m => m * magnitude >= raw) * magnitude;
  return step;
};

// ============ Step Components ============

// --- Raw Data View ---
const RawDataView = ({ data }) => {
  const conditions = Object.keys(data).filter(k => data[k]?.trajectoryData);
  const [selectedCondition, setSelectedCondition] = useState(conditions[0] || 'numbers');

  const condition = data[selectedCondition] || data[conditions[0]];
  const trajectoryData = condition?.trajectoryData;

  if (!condition || !trajectoryData || trajectoryData.length === 0) return null;

  const firstStroke = trajectoryData[0];
  if (!firstStroke || firstStroke.length === 0) return null;

  const displayPoints = firstStroke.slice(0, 20);
  const totalPoints = trajectoryData.reduce((sum, s) => sum + s.length, 0);

  return (
    <div className="figure-panel not-prose" role="figure" aria-label="Your raw data">
      <p className="figure-title">Your raw data</p>
      <ConditionSelector data={data} selected={selectedCondition} onChange={setSelectedCondition} />
      <p className="figure-text" style={{ marginBottom: 12 }}>
        Showing the first {displayPoints.length} samples from your first sub-trail.
        You generated <strong>{totalPoints} total data points</strong> across {trajectoryData.length} sub-trails.
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table className="data-table data-table-mono">
          <thead>
            <tr>
              <th>Sample</th>
              <th>X (px)</th>
              <th>Y (px)</th>
              <th>Time (ms)</th>
              <th>&Delta;t (ms)</th>
            </tr>
          </thead>
          <tbody>
            {displayPoints.map((p, i) => (
              <tr key={i}>
                <td>{i}</td>
                <td>{p.x.toFixed(1)}</td>
                <td>{p.y.toFixed(1)}</td>
                <td>{p.timestamp.toFixed(1)}</td>
                <td>{i > 0 ? (p.timestamp - displayPoints[i - 1].timestamp).toFixed(1) : '\u2014'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {firstStroke.length > 20 && (
        <p className="figure-caption">
          ...and {firstStroke.length - 20} more samples in this sub-trail alone.
        </p>
      )}
    </div>
  );
};

// --- Segments View ---
const SegmentsView = ({ data }) => {
  const canvasRef = useRef(null);
  const conditions = Object.keys(data).filter(k => data[k]?.trajectoryData);
  const [selectedCondition, setSelectedCondition] = useState(conditions[0] || 'numbers');

  const condition = data[selectedCondition] || data[conditions[0]];
  const trajectoryData = condition?.trajectoryData;
  const targets = condition?.targets;

  // Older data predates the recorded layout and always used 800x600
  const source = condition?.canvas ?? { width: 800, height: 600 };
  const CANVAS_W = 600;
  const CANVAS_H = Math.round(CANVAS_W * source.height / source.width);
  const c = useThemeColors();
  const segmentColor = (idx, n) => `hsl(${idx * 360 / n}, 55%, ${c?.dark ? 64 : 45}%)`;

  useEffect(() => {
    if (!trajectoryData || !targets || !c) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = prepareCanvas(canvas, CANVAS_W, CANVAS_H);
    const k = labelScale(canvas, CANVAS_W);

    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = c.card;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Scale from the task canvas to our display canvas
    const sx = CANVAS_W / source.width;
    const sy = CANVAS_H / source.height;

    const numSegments = trajectoryData.length;
    trajectoryData.forEach((stroke, idx) => {
      if (stroke.length < 2) return;
      ctx.strokeStyle = segmentColor(idx, numSegments);
      ctx.lineWidth = 3 * k;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(stroke[0].x * sx, stroke[0].y * sy);
      for (let i = 1; i < stroke.length; i++) {
        ctx.lineTo(stroke[i].x * sx, stroke[i].y * sy);
      }
      ctx.stroke();
    });

    // Draw targets
    targets.forEach((t) => {
      ctx.beginPath();
      ctx.arc(t.x * sx, t.y * sy, 15 * k, 0, 2 * Math.PI);
      ctx.fillStyle = c.paper;
      ctx.fill();
      ctx.strokeStyle = c.ruleMed;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = c.ink;
      ctx.font = `600 ${12 * k}px -apple-system, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t.label, t.x * sx, t.y * sy);
    });
  }, [trajectoryData, targets, selectedCondition, c, CANVAS_W, CANVAS_H]);

  if (!condition || !trajectoryData) return null;

  const segmentStats = trajectoryData.map((stroke, idx) => {
    const distance = stroke.reduce((acc, p, i) => {
      if (i === 0) return 0;
      return acc + Math.sqrt((p.x - stroke[i - 1].x) ** 2 + (p.y - stroke[i - 1].y) ** 2);
    }, 0);
    const duration = stroke.length > 1 ? stroke[stroke.length - 1].timestamp - stroke[0].timestamp : 0;
    return { points: stroke.length, distance: distance.toFixed(0), duration: duration.toFixed(0) };
  });

  return (
    <div className="figure-panel not-prose" role="figure" aria-label="Your path, segmented">
      <p className="figure-title">Your path, segmented</p>
      <ConditionSelector data={data} selected={selectedCondition} onChange={setSelectedCondition} />
      <div style={chartFrame}>
        <canvas ref={canvasRef} width={CANVAS_W} height={CANVAS_H}
          style={canvasStyle(CANVAS_W, CANVAS_H)} />
      </div>
      <div className="figure-text" style={{ marginBottom: 12 }}>
        <strong>{trajectoryData.length} sub-trails</strong> extracted. Each color is a single goal-directed movement
        between consecutive targets.
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 8 }}>
        {segmentStats.map((s, i) => (
          <div key={i} className="segment-chip" style={{ borderLeftColor: segmentColor(i, segmentStats.length) }}>
            <div className="segment-chip-title">
              {targets[i]?.label} &rarr; {targets[i + 1]?.label}
            </div>
            <div>
              {s.points} samples &middot; {s.distance}px &middot; {s.duration}ms
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// --- Velocity View ---
const VelocityView = ({ data }) => {
  const canvasRef = useRef(null);
  const conditions = Object.keys(data).filter(k => data[k]?.trajectoryData);
  const [selectedCondition, setSelectedCondition] = useState(conditions[0] || 'numbers');
  const [selectedSegment, setSelectedSegment] = useState(0);

  const condition = data[selectedCondition] || data[conditions[0]];
  const trajectoryData = condition?.trajectoryData;
  const targets = condition?.targets;
  const stroke = trajectoryData?.[selectedSegment];

  const velocities = useMemo(() => stroke ? computeVelocities(stroke) : [], [stroke]);
  const smoothedV = useMemo(() => smoothArray(velocities.map(v => v.v), 5), [velocities]);
  const peakIdx = useMemo(() => getPeakIndex(smoothedV), [smoothedV]);
  const normalizedPeakTiming = velocities.length > 1 ? peakIdx / (smoothedV.length - 1) : 0.5;

  const CANVAS_W = 600;
  const CANVAS_H = 300;
  const PAD = { left: 70, right: 20, top: 30, bottom: 45 };
  const plotW = CANVAS_W - PAD.left - PAD.right;
  const plotH = CANVAS_H - PAD.top - PAD.bottom;

  const c = useThemeColors();

  // Reset segment selection when condition changes
  useEffect(() => { setSelectedSegment(0); }, [selectedCondition]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || smoothedV.length === 0 || !c) return;
    const ctx = prepareCanvas(canvas, CANVAS_W, CANVAS_H);
    const k = labelScale(canvas, CANVAS_W, 1.5);

    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = c.card;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const vStep = niceStep(Math.max(...smoothedV), 4);
    const maxV = Math.ceil((Math.max(...smoothedV) * 1.05) / vStep) * vStep;
    const vTicks = Math.round(maxV / vStep);
    const minT = velocities[0].t;
    const maxT = velocities[velocities.length - 1].t;
    const timeRange = maxT - minT || 1;

    const toX = (t) => PAD.left + ((t - minT) / timeRange) * plotW;
    const toY = (v) => PAD.top + plotH - (v / maxV) * plotH;

    // Grid lines
    ctx.strokeStyle = c.rule;
    ctx.lineWidth = 1;
    for (let i = 0; i <= vTicks; i++) {
      const y = PAD.top + (plotH * i / vTicks);
      ctx.beginPath();
      ctx.moveTo(PAD.left, y);
      ctx.lineTo(PAD.left + plotW, y);
      ctx.stroke();
    }

    // Plot area border
    ctx.strokeStyle = c.ruleMed;
    ctx.strokeRect(PAD.left, PAD.top, plotW, plotH);

    // Velocity curve
    ctx.strokeStyle = c.rust;
    ctx.lineWidth = 2.5 * k;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    smoothedV.forEach((v, i) => {
      const x = toX(velocities[i].t);
      const y = toY(v);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Peak vertical dashed line
    const peakX = toX(velocities[peakIdx].t);
    const peakY = toY(smoothedV[peakIdx]);
    ctx.strokeStyle = c.rust;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(peakX, PAD.top);
    ctx.lineTo(peakX, PAD.top + plotH);
    ctx.stroke();
    ctx.setLineDash([]);

    // Peak marker
    ctx.beginPath();
    ctx.arc(peakX, peakY, 6 * k, 0, 2 * Math.PI);
    ctx.fillStyle = c.rust;
    ctx.fill();
    ctx.strokeStyle = c.card;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Peak annotation
    ctx.fillStyle = c.rust;
    ctx.font = `600 ${12 * k}px -apple-system, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    const peakLabel = `Peak: ${(normalizedPeakTiming * 100).toFixed(0)}% through movement`;
    const labelX = Math.min(Math.max(peakX, PAD.left + 100), PAD.left + plotW - 100);
    ctx.fillText(peakLabel, labelX, PAD.top - 8);

    // Y axis label
    ctx.fillStyle = c.inkMid;
    ctx.font = `${12 * k}px -apple-system, system-ui, sans-serif`;
    ctx.save();
    ctx.translate(10 + 5 * k, PAD.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText('Velocity (px/s)', 0, 0);
    ctx.restore();

    // X axis label
    ctx.textAlign = 'center';
    ctx.fillText('Time into sub-trail (ms)', PAD.left + plotW / 2, CANVAS_H - 5);

    // Y tick labels
    ctx.font = `${11 * k}px "SF Mono", Menlo, monospace`;
    ctx.textAlign = 'right';
    for (let i = 0; i <= vTicks; i++) {
      const val = Math.round(maxV - vStep * i).toLocaleString('en-US');
      ctx.fillText(val, PAD.left - 8, PAD.top + plotH * i / vTicks + 4);
    }

    // X tick labels
    ctx.textAlign = 'center';
    // Label elapsed time within the sub-trail at round intervals
    const tStep = niceStep(timeRange, 4);
    for (let t = 0; t <= timeRange + 0.001; t += tStep) {
      ctx.fillText(String(Math.round(t)), toX(minT + t), PAD.top + plotH + 12 + 6 * k);
    }
  }, [smoothedV, velocities, peakIdx, normalizedPeakTiming, selectedSegment, selectedCondition, c]);

  if (!condition || !trajectoryData || !stroke || smoothedV.length === 0) return null;

  return (
    <div className="figure-panel not-prose" role="figure" aria-label="Velocity profile">
      <p className="figure-title">Velocity profile</p>
      <ConditionSelector data={data} selected={selectedCondition} onChange={setSelectedCondition} />
      <div className="figure-toolbar" style={{ justifyContent: 'flex-start' }}>
        <label className="figure-text" htmlFor="velocity-subtrail" style={{ fontWeight: 600 }}>Sub-trail</label>
        <select
          id="velocity-subtrail"
          className="select"
          value={selectedSegment}
          onChange={(e) => setSelectedSegment(Number(e.target.value))}
        >
          {trajectoryData.map((_, i) => (
            <option key={i} value={i}>
              {targets[i]?.label} &rarr; {targets[i + 1]?.label}
            </option>
          ))}
        </select>
      </div>
      <div style={chartFrame}>
        <canvas ref={canvasRef} width={CANVAS_W} height={CANVAS_H}
          style={canvasStyle(CANVAS_W, CANVAS_H)} />
      </div>
      <div className="figure-text">
        Peak velocity of <strong>{smoothedV[peakIdx]?.toFixed(0)} px/s</strong> occurs
        at <strong>{(normalizedPeakTiming * 100).toFixed(0)}%</strong> of the way through this sub-trail.
        Try selecting different sub-trails to see how consistent (or inconsistent) the timing is.
      </div>
    </div>
  );
};

// --- Peak Timing View ---
const PeakTimingView = ({ data }) => {
  const canvasRef = useRef(null);

  const conditionData = useMemo(() => {
    const result = {};
    for (const [key, condition] of Object.entries(data)) {
      if (!condition?.trajectoryData) continue;

      const timings = condition.trajectoryData.map(stroke => {
        const velocities = computeVelocities(stroke);
        if (velocities.length < 3) return null;
        const smoothed = smoothArray(velocities.map(v => v.v), 5);
        const peakIdx = getPeakIndex(smoothed);
        return peakIdx / (smoothed.length - 1);
      }).filter(t => t !== null);

      const avgVelocities = condition.trajectoryData.map(stroke => {
        const vel = computeVelocities(stroke);
        if (vel.length === 0) return 0;
        return vel.reduce((sum, v) => sum + v.v, 0) / vel.length;
      });

      result[key] = {
        timings,
        meanTiming: timings.length > 0 ? timings.reduce((a, b) => a + b, 0) / timings.length : 0,
        avgVelocity: avgVelocities.length > 0
          ? avgVelocities.reduce((a, b) => a + b, 0) / avgVelocities.length
          : 0,
      };
    }
    return result;
  }, [data]);

  const conditions = Object.keys(conditionData);
  const hasComparison = conditions.length === 2;

  const CANVAS_W = 600;
  const CANVAS_H = hasComparison ? 220 : 150;
  const PAD = { left: 110, right: 30, top: 35, bottom: 35 };
  const plotW = CANVAS_W - PAD.left - PAD.right;
  const rowH = 55;

  const c = useThemeColors();
  const colors = { numbers: c?.inkMid, alternating: c?.rust };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || conditions.length === 0 || !c) return;
    const ctx = prepareCanvas(canvas, CANVAS_W, CANVAS_H);
    const k = labelScale(canvas, CANVAS_W, 1.3);
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = c.card;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const toX = (t) => PAD.left + t * plotW;

    // Grid
    ctx.strokeStyle = c.rule;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 10; i++) {
      const x = toX(i / 10);
      ctx.beginPath();
      ctx.moveTo(x, PAD.top - 5);
      ctx.lineTo(x, PAD.top + conditions.length * rowH);
      ctx.stroke();
    }

    // X axis labels
    ctx.fillStyle = c.inkMid;
    ctx.font = `${11 * k}px "SF Mono", Menlo, monospace`;
    ctx.textAlign = 'center';
    for (let i = 0; i <= 10; i += k > 1.15 ? 2 : 1) {
      ctx.fillText((i * 10) + '%', toX(i / 10), CANVAS_H - 10);
    }

    // Draw each condition
    const labels = { numbers: 'Numbers', alternating: 'Alternating' };

    // Sort so numbers comes first if present
    const sortedConditions = [...conditions].sort((a, b) => a === 'numbers' ? -1 : 1);

    sortedConditions.forEach((key, rowIdx) => {
      const cd = conditionData[key];
      const centerY = PAD.top + rowIdx * rowH + rowH / 2;
      const color = colors[key] || c.inkMid;

      // Row label
      ctx.fillStyle = c.ink;
      ctx.font = `600 ${13 * k}px -apple-system, system-ui, sans-serif`;
      ctx.textAlign = 'right';
      ctx.fillText(labels[key] || key, PAD.left - 14, centerY + 4);

      // Individual dots with deterministic jitter
      cd.timings.forEach((t, i) => {
        ctx.beginPath();
        const jitter = (((i * 7 + 3) % 11) / 11 - 0.5) * 20;
        ctx.arc(toX(t), centerY + jitter, 5 * k, 0, 2 * Math.PI);
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = color;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });

      // Mean line
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(toX(cd.meanTiming), centerY - rowH / 2 + 8);
      ctx.lineTo(toX(cd.meanTiming), centerY + rowH / 2 - 8);
      ctx.stroke();

      // Mean label
      ctx.fillStyle = color;
      ctx.font = `600 ${11 * k}px "SF Mono", Menlo, monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(`\u03BC = ${(cd.meanTiming * 100).toFixed(1)}%`, toX(cd.meanTiming), centerY - rowH / 2);
    });
  }, [conditionData, conditions.length, CANVAS_H, c]);

  if (conditions.length === 0) return null;

  return (
    <div className="figure-panel not-prose" role="figure" aria-label="Peak velocity timing across sub-trails">
      <p className="figure-title">Peak velocity timing across sub-trails</p>
      <div style={chartFrame}>
        <canvas ref={canvasRef} width={CANVAS_W} height={CANVAS_H}
          style={canvasStyle(CANVAS_W, CANVAS_H)} />
      </div>

      <div className="figure-text">
        <p>
          Each dot is one sub-trail&rsquo;s normalized peak velocity timing &mdash; where in the movement
          you reached your fastest speed. The vertical line marks the mean.
        </p>
        {hasComparison ? (
          <dl className="condition-summary">
            <div>
              <dt className="series-low">Numbers</dt>
              <dd>
                mean peak at {(conditionData.numbers?.meanTiming * 100).toFixed(1)}%,
                avg speed {conditionData.numbers?.avgVelocity.toFixed(0)} px/s
              </dd>
            </div>
            <div>
              <dt className="series-high">Alternating</dt>
              <dd>
                mean peak at {(conditionData.alternating?.meanTiming * 100).toFixed(1)}%,
                avg speed {conditionData.alternating?.avgVelocity.toFixed(0)} px/s
              </dd>
            </div>
          </dl>
        ) : (
          <p>Complete both conditions to compare timing across cognitive loads.</p>
        )}
      </div>
    </div>
  );
};

// ============ Waiting State ============

const WaitingPlaceholder = ({ title, message }) => (
  <div className="figure-panel figure-waiting not-prose" role="figure" aria-label={title}>
    <p className="figure-title" style={{ marginBottom: 0 }}>{title}</p>
    <p>{message || 'Complete the Connect the Dots task above to see your data here.'}</p>
  </div>
);

// ============ Main Component ============

const PipelineStep = ({ step }) => {
  const data = useThesisData();

  if (!data || Object.keys(data).length === 0) {
    const titles = {
      'raw-data': 'Your raw data',
      'segments': 'Your path, segmented',
      'velocity': 'Velocity profile',
      'peak-timing': 'Peak velocity timing across sub-trails',
    };
    const messages = {
      'raw-data': 'Complete the task above to see your raw trajectory data.',
      'segments': 'Complete the task above to see your path segmented into sub-trails.',
      'velocity': 'Complete the task above to see your velocity profile.',
      'peak-timing': 'Complete the task above to see your peak velocity timing analysis.',
    };
    return <WaitingPlaceholder title={titles[step]} message={messages[step]} />;
  }

  switch (step) {
    case 'raw-data': return <RawDataView data={data} />;
    case 'segments': return <SegmentsView data={data} />;
    case 'velocity': return <VelocityView data={data} />;
    case 'peak-timing': return <PeakTimingView data={data} />;
    default: return null;
  }
};

export default PipelineStep;
