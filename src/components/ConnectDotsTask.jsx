import React, { useState, useRef, useEffect } from 'react';
import { useThemeColors } from '../lib/theme';
import Segmented from './Segmented';

// The study used an 800x600 canvas. On narrow screens that shrinks targets
// below a usable touch size, so phones get a compact portrait layout with
// larger targets. The layout is recorded with the data.
const LAYOUTS = {
  standard: { name: 'standard', width: 800, height: 600, radius: 25, margin: 50 },
  compact: { name: 'compact', width: 360, height: 480, radius: 26, margin: 12 },
};
const COMPACT_BELOW = 560; // figure width in CSS px

const pickLayout = (figureWidth) =>
  figureWidth && figureWidth < COMPACT_BELOW ? LAYOUTS.compact : LAYOUTS.standard;

const ConnectDotsTask = ({ onComplete, footer } = {}) => {
  const canvasRef = useRef(null);
  const figureRef = useRef(null);
  const [layout, setLayout] = useState(LAYOUTS.standard);
  const [difficulty, setDifficulty] = useState('numbers'); // 'numbers' or 'alternating'
  const [targets, setTargets] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isDrawing, setIsDrawing] = useState(false);
  const [trajectoryData, setTrajectoryData] = useState([]);
  const [currentStroke, setCurrentStroke] = useState([]);
  const [completed, setCompleted] = useState(false);
  const [showData, setShowData] = useState(false);
  const startTimeRef = useRef(null);
  const [pixelRatio, setPixelRatio] = useState(1);
  const c = useThemeColors();

  useEffect(() => {
    setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  }, []);

  const { width: CANVAS_WIDTH, height: CANVAS_HEIGHT, radius: DOT_RADIUS } = layout;
  const NUM_TARGETS = 12;
  const MIN_POINT_DISTANCE = 5; // Minimum distance (in pixels) between consecutive points
  const BORDER_PADDING = DOT_RADIUS + layout.margin; // Extra padding around canvas borders

  // Generate random positions for targets
  const generateTargets = (diff, geom) => {
    const newTargets = [];
    const pad = geom.radius + geom.margin;

    for (let i = 0; i < NUM_TARGETS; i++) {
      let x, y, tooClose;
      let attempts = 0;
      do {
        x = pad + Math.random() * (geom.width - 2 * pad);
        y = pad + Math.random() * (geom.height - 2 * pad);

        // Check if too close to existing targets (relax slightly if crowded)
        const minDist = geom.radius * (attempts++ > 400 ? 2.4 : 3);
        tooClose = newTargets.some(target => {
          const dist = Math.sqrt((target.x - x) ** 2 + (target.y - y) ** 2);
          return dist < minDist;
        });
      } while (tooClose);

      let label;
      if (diff === 'numbers') {
        label = (i + 1).toString();
      } else {
        // Alternating: 1, A, 2, B, 3, C, etc.
        label = i % 2 === 0
          ? ((i / 2) + 1).toString()
          : String.fromCharCode(65 + Math.floor(i / 2));
      }

      newTargets.push({ x, y, label, index: i });
    }

    return newTargets;
  };

  // Initialize targets when difficulty changes
  useEffect(() => {
    resetTask();
  }, [difficulty]);

  // Draw canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !c) return;

    const ctx = canvas.getContext('2d');
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    // Clear canvas
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw background — card white, so the paper-toned targets read clearly
    ctx.fillStyle = c.card;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw boundary indicator — warm stone border
    ctx.strokeStyle = c.ruleMed;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    // Inset enough that the outermost targets sit inside it
    const inset = Math.max(4, BORDER_PADDING - DOT_RADIUS - 8);
    ctx.strokeRect(inset, inset, CANVAS_WIDTH - 2 * inset, CANVAS_HEIGHT - 2 * inset);
    ctx.setLineDash([]); // Reset line dash

    // Draw completed trajectory lines — accent color
    trajectoryData.forEach((stroke, idx) => {
      if (stroke.length > 1) {
        ctx.strokeStyle = c.rust;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(stroke[0].x, stroke[0].y);
        for (let i = 1; i < stroke.length; i++) {
          ctx.lineTo(stroke[i].x, stroke[i].y);
        }
        ctx.stroke();
      }
    });

    // Draw current stroke
    if (currentStroke.length > 1) {
      ctx.strokeStyle = c.rust;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(currentStroke[0].x, currentStroke[0].y);
      for (let i = 1; i < currentStroke.length; i++) {
        ctx.lineTo(currentStroke[i].x, currentStroke[i].y);
      }
      ctx.stroke();
    }

    // Draw targets
    targets.forEach((target, idx) => {
      const isCompleted = completed || idx < currentIndex;

      // Draw circle
      ctx.beginPath();
      ctx.arc(target.x, target.y, DOT_RADIUS, 0, 2 * Math.PI);

      if (isCompleted) {
        ctx.fillStyle = c.rust; // accent for completed
        ctx.strokeStyle = c.rustDeep;
      } else {
        ctx.fillStyle = c.paper; // warm stone for incomplete
        ctx.strokeStyle = c.ruleMed;
      }

      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();

      // Draw label
      ctx.fillStyle = isCompleted ? c.onRust : c.ink;
      ctx.font = `600 ${layout.name === 'compact' ? 17 : 18}px -apple-system, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(target.label, target.x, target.y);
    });

  }, [targets, currentIndex, trajectoryData, currentStroke, completed, pixelRatio, c, layout]);

  useEffect(() => {
    if (completed && onComplete) {
      onComplete({
        difficulty,
        canvas: { layout: layout.name, width: CANVAS_WIDTH, height: CANVAS_HEIGHT, targetRadius: DOT_RADIUS },
        trajectoryData,
        targets: targets.map(t => ({ x: t.x, y: t.y, label: t.label, index: t.index })),
        totalTime: trajectoryData.length > 0
          ? trajectoryData[trajectoryData.length - 1][trajectoryData[trajectoryData.length - 1].length - 1].timestamp
          : 0
      });
    }
  }, [completed]);

  const resetTask = () => {
    const next = pickLayout(figureRef.current?.clientWidth);
    setLayout(next);
    setTargets(generateTargets(difficulty, next));
    setCurrentIndex(0);
    setIsDrawing(false);
    setTrajectoryData([]);
    setCurrentStroke([]);
    setCompleted(false);
    setShowData(false);
    startTimeRef.current = null;
  };

  // Switch layouts on resize, but never in the middle of an attempt
  useEffect(() => {
    if (isDrawing || currentIndex > 0) return;
    const handleResize = () => {
      if (pickLayout(figureRef.current?.clientWidth).name !== layout.name) resetTask();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isDrawing, currentIndex, layout, difficulty]);

  const getMousePos = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  };

  const isInsideTarget = (pos, target) => {
    const dist = Math.sqrt((pos.x - target.x) ** 2 + (pos.y - target.y) ** 2);
    return dist <= DOT_RADIUS;
  };

  const handleMouseDown = (e) => {
    if (completed) return;
    // Keep receiving moves if a finger or pen drifts off the canvas
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Pointer already released; capture is best-effort
    }

    const pos = getMousePos(e);
    const currentTarget = targets[currentIndex];

    if (isInsideTarget(pos, currentTarget)) {
      setIsDrawing(true);
      if (startTimeRef.current === null) {
        startTimeRef.current = performance.now();
      }

      // Mark the clicked target as complete immediately
      // This means we're starting to draw TO the next target
      const fromTargetIndex = currentIndex;
      setCurrentIndex(prev => {
        // If this is the last target, the task will complete
        if (prev === targets.length - 1) {
          setCompleted(true);
          setIsDrawing(false);
          return prev;
        }
        return prev + 1;
      });

      setCurrentStroke([{
        x: pos.x,
        y: pos.y,
        timestamp: performance.now() - startTimeRef.current,
        targetIndex: fromTargetIndex
      }]);
    }
  };

  const handleMouseMove = (e) => {
    if (!isDrawing) return;

    const pos = getMousePos(e);

    // Check minimum distance from previous point to improve data quality
    // Only add the point if it's far enough from the last point
    if (currentStroke.length > 0) {
      const lastPoint = currentStroke[currentStroke.length - 1];
      const dist = Math.sqrt(
        (pos.x - lastPoint.x) ** 2 + (pos.y - lastPoint.y) ** 2
      );
      if (dist < MIN_POINT_DISTANCE) {
        return; // Skip this point, it's too close to the previous one
      }
    }

    // Get the target we're drawing TO (which is currentIndex)
    const targetWeAreDrawingTo = targets[currentIndex];

    setCurrentStroke(prev => [...prev, {
      x: pos.x,
      y: pos.y,
      timestamp: performance.now() - startTimeRef.current,
      targetIndex: currentIndex
    }]);

    // Check if we've entered the target we're aiming for
    if (isInsideTarget(pos, targetWeAreDrawingTo)) {
      // We're inside the target - check if this is different from last position
      const lastStroke = currentStroke[currentStroke.length - 1];
      if (!lastStroke || !isInsideTarget(lastStroke, targetWeAreDrawingTo)) {
        // Just entered the target, move to next
        const finalStroke = [...currentStroke, {
          x: pos.x,
          y: pos.y,
          timestamp: performance.now() - startTimeRef.current,
          targetIndex: currentIndex
        }];

        setTrajectoryData(prev => [...prev, finalStroke]);
        setCurrentStroke([]);

        // Check if we just reached the last target
        if (currentIndex === targets.length - 1) {
          // Task completed!
          setCompleted(true);
          setIsDrawing(false);
        } else {
          setCurrentIndex(prev => prev + 1);
        }
      }
    }
  };

  const handleMouseUp = (e) => {
    if (!isDrawing) return;

    // If we're still drawing when mouse is released, the task failed
    // (they lifted the mouse before reaching the target)
    if (!completed) {
      resetTask();
    }

    setIsDrawing(false);
  };

  const downloadTrajectoryData = () => {
    const dataStr = JSON.stringify({
      difficulty,
      canvas: { layout: layout.name, width: CANVAS_WIDTH, height: CANVAS_HEIGHT, targetRadius: DOT_RADIUS },
      targets: targets.map(t => ({ x: t.x, y: t.y, label: t.label, index: t.index })),
      trajectoryData,
      totalTime: trajectoryData.length > 0
        ? trajectoryData[trajectoryData.length - 1][trajectoryData[trajectoryData.length - 1].length - 1].timestamp
        : 0
    }, null, 2);

    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `trajectory-data-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const getTrajectoryStats = () => {
    if (trajectoryData.length === 0) return null;

    const stats = trajectoryData.map((stroke, idx) => {
      const distance = stroke.reduce((acc, point, i) => {
        if (i === 0) return 0;
        const dx = point.x - stroke[i-1].x;
        const dy = point.y - stroke[i-1].y;
        return acc + Math.sqrt(dx * dx + dy * dy);
      }, 0);

      const duration = stroke[stroke.length - 1].timestamp - stroke[0].timestamp;
      const avgVelocity = distance / (duration / 1000); // pixels per second

      return {
        segment: `${targets[idx].label} → ${targets[idx + 1]?.label || 'End'}`,
        points: stroke.length,
        distance: distance.toFixed(2),
        duration: duration.toFixed(0),
        avgVelocity: avgVelocity.toFixed(2)
      };
    });

    return stats;
  };

  const locked = isDrawing || (currentIndex > 0 && !completed);
  const conditions = [
    { value: 'numbers', label: 'Numbers' },
    { value: 'alternating', label: 'Alternating' },
  ];

  return (
    <figure className="figure-panel not-prose" ref={figureRef} aria-labelledby="task-title">
      <p className="figure-title" id="task-title">Connect the dots</p>
      <div className="figure-toolbar">
        <Segmented
          label="Condition"
          options={conditions}
          value={difficulty}
          onChange={setDifficulty}
          isDisabled={(value) => locked && difficulty !== value}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span className="task-status" aria-live="polite">
            {completed
              ? <strong>Complete</strong>
              : <><strong>{currentIndex}</strong> of {NUM_TARGETS}</>}
          </span>
          <button type="button" className="btn btn-quiet" onClick={resetTask}>
            Reset
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH * pixelRatio}
        height={CANVAS_HEIGHT * pixelRatio}
        onPointerDown={handleMouseDown}
        onPointerMove={handleMouseMove}
        onPointerUp={handleMouseUp}
        onPointerCancel={handleMouseUp}
        className="task-canvas"
        style={{ aspectRatio: `${CANVAS_WIDTH} / ${CANVAS_HEIGHT}` }}
        aria-label={`Connect the dots task, ${difficulty} condition`}
      />

      <figcaption className="figure-caption">
        Press on dot 1 and, without lifting, draw through every dot in order
        {difficulty === 'alternating' ? ', alternating numbers and letters (1, A, 2, B…)' : ''}. Lifting early resets the task.
      </figcaption>

      {completed && (
        <div className="task-result">
          <div className="task-result-head">
            <p className="task-result-title">
              <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="8" /><path d="M6.5 10.2 9 12.5l4.5-5" /></svg>
              Task complete
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button type="button" className="btn btn-quiet" onClick={() => setShowData(!showData)} aria-expanded={showData}>
                {showData ? 'Hide' : 'Show'} trajectory data
              </button>
              <button type="button" className="btn btn-primary" onClick={downloadTrajectoryData}>
                Download JSON
              </button>
            </div>
          </div>

          {showData && (
            <div style={{ marginTop: 16, display: 'grid', gap: 16 }}>
              <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Segment</th>
                      <th>Points</th>
                      <th>Distance (px)</th>
                      <th>Duration (ms)</th>
                      <th>Avg velocity (px/s)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {getTrajectoryStats()?.map((stat, idx) => (
                      <tr key={idx}>
                        <td>{stat.segment}</td>
                        <td>{stat.points}</td>
                        <td>{stat.distance}</td>
                        <td>{stat.duration}</td>
                        <td>{stat.avgVelocity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div>
                <pre style={{ fontSize: 12, background: 'var(--card)', padding: 12, borderRadius: 8, overflow: 'auto', maxHeight: 240, boxShadow: 'inset 0 0 0 1px var(--rule)', fontFamily: '"SF Mono", Menlo, monospace', color: 'var(--ink-mid)', margin: 0 }}>
                  {JSON.stringify({
                    difficulty,
                    numSegments: trajectoryData.length,
                    totalPoints: trajectoryData.reduce((acc, stroke) => acc + stroke.length, 0),
                    samplePoint: trajectoryData[0]?.[0]
                  }, null, 2)}
                </pre>
                <p className="figure-caption">Preview only. Download the JSON for the full trajectory.</p>
              </div>
            </div>
          )}
        </div>
      )}

      {footer}
    </figure>
  );
};

export default ConnectDotsTask;
