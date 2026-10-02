import React, { useRef, useEffect } from 'react';
import { onThemeChange } from '../lib/theme';

// Configuration
const DOT_SPACING = 16; // pixels between dot centers
const DOT_RADIUS = 1.15;
const MAX_DISTANCE = 120; // Maximum effect distance
const MAX_DISTANCE_SQ = MAX_DISTANCE * MAX_DISTANCE;
const STRENGTH = 12; // How much dots move
const EASING = 0.14; // How quickly dots return to position

const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

const DotGridBackground = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const interactive = !reduceMotion && finePointer;

    // Resting dots use the rule color; dots near the cursor warm toward the accent
    let REST = [216, 211, 203];
    let NEAR = [196, 150, 132];
    const readColors = () => {
      const styles = getComputedStyle(document.documentElement);
      REST = hexToRgb(styles.getPropertyValue('--dot').trim() || '#D8D3CB');
      NEAR = hexToRgb(styles.getPropertyValue('--dot-near').trim() || '#C49684');
    };
    readColors();

    let dots = [];
    let width = 0;
    let height = 0;
    const mouse = { x: -1e4, y: -1e4 };
    let frame = null;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      dots = [];
      const offset = DOT_SPACING / 2;
      for (let x = offset; x < width + DOT_SPACING; x += DOT_SPACING) {
        for (let y = offset; y < height + DOT_SPACING; y += DOT_SPACING) {
          dots.push({ x, y, cx: x, cy: y, heat: 0 });
        }
      }
      draw();
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = `rgb(${REST.join(',')})`;
      ctx.beginPath();
      for (const d of dots) {
        if (d.heat > 0.02) continue;
        ctx.moveTo(d.cx + DOT_RADIUS, d.cy);
        ctx.arc(d.cx, d.cy, DOT_RADIUS, 0, Math.PI * 2);
      }
      ctx.fill();

      for (const d of dots) {
        if (d.heat <= 0.02) continue;
        const c = REST.map((r, i) => Math.round(r + (NEAR[i] - r) * d.heat));
        ctx.fillStyle = `rgb(${c.join(',')})`;
        ctx.beginPath();
        ctx.arc(d.cx, d.cy, DOT_RADIUS + d.heat * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    // Step the simulation; returns true while any dot is still moving
    const step = () => {
      let moving = false;
      for (const d of dots) {
        const dx = mouse.x - d.x;
        const dy = mouse.y - d.y;
        const distSq = dx * dx + dy * dy;
        let tx = d.x;
        let ty = d.y;
        let heat = 0;
        if (distSq < MAX_DISTANCE_SQ) {
          const dist = Math.sqrt(distSq) || 1;
          const force = (MAX_DISTANCE - dist) / MAX_DISTANCE;
          tx = d.x - (dx / dist) * force * STRENGTH;
          ty = d.y - (dy / dist) * force * STRENGTH;
          heat = force;
        }
        d.cx += (tx - d.cx) * EASING;
        d.cy += (ty - d.cy) * EASING;
        d.heat += (heat - d.heat) * EASING;
        if (Math.abs(tx - d.cx) > 0.05 || Math.abs(ty - d.cy) > 0.05 || Math.abs(heat - d.heat) > 0.01) {
          moving = true;
        }
      }
      return moving;
    };

    const tick = () => {
      const moving = step();
      draw();
      frame = moving ? requestAnimationFrame(tick) : null;
    };

    const wake = () => {
      if (frame === null) frame = requestAnimationFrame(tick);
    };

    const handleMouseMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      wake();
    };

    const handleMouseLeave = () => {
      mouse.x = -1e4;
      mouse.y = -1e4;
      wake();
    };

    const handleThemeChange = () => {
      readColors();
      draw();
    };

    resize();
    window.addEventListener('resize', resize);
    const stopWatchingTheme = onThemeChange(handleThemeChange);
    if (interactive) {
      window.addEventListener('mousemove', handleMouseMove, { passive: true });
      document.documentElement.addEventListener('mouseleave', handleMouseLeave);
    }

    return () => {
      window.removeEventListener('resize', resize);
      stopWatchingTheme();
      window.removeEventListener('mousemove', handleMouseMove);
      document.documentElement.removeEventListener('mouseleave', handleMouseLeave);
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: 0,
        pointerEvents: 'none',
        opacity: 0.55,
      }}
    />
  );
};

export default DotGridBackground;
