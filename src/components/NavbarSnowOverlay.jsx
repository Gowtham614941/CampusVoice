import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const RIM_SAMPLES = 72;
const BOTTOM_SAMPLES = 96;
const MAX_ACTIVE_ENTITIES = 60;
const MAX_SNOWFLAKES = 22;
const GRAVITY = 0.45;
const MIN_SNOWBALL_RADIUS = 8;
const MAX_SNOWBALL_RADIUS = 19;
const SNOWMAN_ROLL_THRESHOLD = 18;
const MIN_BUILT_SNOWMAN_SCALE = 1.45;
const MAX_BUILT_SNOWMAN_SCALE = 3.6;
const MAX_BUILT_BOTTOM_SNOWMEN = 6;
const MAX_BUILT_RIM_SNOWMEN = 2;
const SCARF_COLORS = ['#7C3AED', '#0891B2', '#F97316', '#059669'];

const FROST_DOTS_LEFT = [
  { cx: 7, cy: 14, r: 1.2, o: 0.72 },
  { cx: 12, cy: 9, r: 1.0, o: 0.62 },
  { cx: 5, cy: 24, r: 1.4, o: 0.6 },
  { cx: 11, cy: 21, r: 0.9, o: 0.52 },
  { cx: 16, cy: 14, r: 0.85, o: 0.35 },
  { cx: 8, cy: 34, r: 1.2, o: 0.58 },
  { cx: 14, cy: 31, r: 0.85, o: 0.3 },
  { cx: 19, cy: 23, r: 0.75, o: 0.2 },
];

function buildBaseProfile() {
  const arr = new Float32Array(RIM_SAMPLES);
  for (let i = 0; i < RIM_SAMPLES; i++) {
    const u = i / (RIM_SAMPLES - 1);
    // Smooth shoulder taper to 0px at left/right rounded pill edges
    const edgeDist = Math.min(u, 1 - u);
    const taper = Math.min(1, Math.max(0, (edgeDist - 0.025) / 0.14));
    const smoothTaper = taper * taper * (3 - 2 * taper);

    // Subtle organic snow trim height between 4px and 7px across the top rim
    const wave =
      5.2 +
      Math.sin(u * Math.PI * 3.2 + 0.4) * 0.9 +
      Math.cos(u * Math.PI * 7.5 + 1.1) * 0.45;
    arr[i] = Math.max(0, Math.min(6.9, wave * smoothTaper));
  }
  return arr;
}

function buildBottomBaseProfile() {
  const arr = new Float32Array(BOTTOM_SAMPLES);
  for (let i = 0; i < BOTTOM_SAMPLES; i++) {
    const u = i / (BOTTOM_SAMPLES - 1);
    const wave =
      8.2 +
      Math.sin(u * Math.PI * 4.5 + 0.6) * 1.8 +
      Math.cos(u * Math.PI * 9.0 + 1.4) * 0.9;
    arr[i] = Math.max(5.5, Math.min(11.5, wave));
  }
  return arr;
}

function getPillTopY(x, rect) {
  const r = Math.min(rect.height / 2, 32);
  const leftCenter = rect.left + r;
  const rightCenter = rect.right - r;

  if (x < leftCenter) {
    const dx = leftCenter - x;
    if (dx >= r) return rect.top + r;
    return rect.top + r - Math.sqrt(Math.max(0, r * r - dx * dx));
  }
  if (x > rightCenter) {
    const dx = x - rightCenter;
    if (dx >= r) return rect.top + r;
    return rect.top + r - Math.sqrt(Math.max(0, r * r - dx * dx));
  }
  return rect.top;
}

function makeSnowballVertices() {
  const verts = [];
  const count = 12;
  for (let i = 0; i < count; i++) {
    verts.push(0.92 + Math.random() * 0.14);
  }
  return verts;
}

/**
 * Decorative subtle Liquid Glass snow rim, inner corner frost,
 * gently replenishing snowflakes, and interactive snowball physics
 * anchored to the top floating navigation pill.
 */
export function NavbarSnowOverlay({ enableSnowfall = true }) {
  const uid = useId().replace(/:/g, '');
  const leftFrostId = `cv-frost-l-${uid}`;
  const rightFrostId = `cv-frost-r-${uid}`;
  const anchorRef = useRef(null);
  const canvasRef = useRef(null);
  const stripRef = useRef(null);
  const bottomStripRef = useRef(null);

  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('dark')
      : false
  );
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [isDragging, setIsDragging] = useState(false);
  const [snowmanHandles, setSnowmanHandles] = useState([]);

  const themeRef = useRef(isDark);
  const reducedMotionRef = useRef(reducedMotion);
  const syncHandlesRef = useRef(() => {});
  themeRef.current = isDark;
  reducedMotionRef.current = reducedMotion;

  const stateRef = useRef({
    baseProfile: buildBaseProfile(),
    snowHeight: buildBaseProfile(),
    bottomBaseProfile: buildBottomBaseProfile(),
    bottomSnowHeight: buildBottomBaseProfile(),
    pillRect: null,
    lastCarveAt: 0,
    lastBottomCarveAt: 0,
    flakes: [],
    snowballs: [],
    particles: [],
    impacts: [],
    builtSnowmen: [],
    scarfIdx: 0,
    drag: {
      active: false,
      source: 'top',
      pointerId: null,
      startX: 0,
      startY: 0,
      x: 0,
      y: 0,
      lastX: 0,
      lastY: 0,
      radius: MIN_SNOWBALL_RADIUS,
      packedMass: 0,
      rollTimeMs: 0,
      lastRollTick: 0,
      snowmanScale: MIN_BUILT_SNOWMAN_SCALE,
      isSnowman: false,
      fromExisting: false,
      hp: 2,
      scarfColor: SCARF_COLORS[0],
      vertices: makeSnowballVertices(),
      samples: [],
    },
  });

  const computeSnowmanCoords = (m, vw, vh) => {
    const st = stateRef.current;
    if (m.location === 'bottom') {
      const mx = Math.max(24, Math.min(vw - 24, m.u * vw));
      const bIdx = Math.max(
        0,
        Math.min(BOTTOM_SAMPLES - 1, Math.round((mx / vw) * (BOTTOM_SAMPLES - 1)))
      );
      const my = vh - st.bottomSnowHeight[bIdx] * 0.7;
      return { mx, my, scale: m.scale || 1.8 };
    }
    if (st.pillRect) {
      const mx = st.pillRect.left + m.u * st.pillRect.width;
      const rIdx = Math.max(
        0,
        Math.min(RIM_SAMPLES - 1, Math.round(m.u * (RIM_SAMPLES - 1)))
      );
      const my = getPillTopY(mx, st.pillRect) - st.snowHeight[rIdx] * 0.65;
      const maxRimScale = Math.min(m.scale || 1.35, Math.max(1.0, (my - 1.5) / 14.0));
      return { mx, my, scale: maxRimScale };
    }
    return null;
  };

  syncHandlesRef.current = () => {
    if (typeof window === 'undefined') return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const next = [];
    for (const m of stateRef.current.builtSnowmen) {
      const pos = computeSnowmanCoords(m, vw, vh);
      if (!pos) continue;
      const w = Math.max(24, Math.round(pos.scale * 13));
      const h = Math.max(26, Math.round(pos.scale * 16));
      next.push({
        id: m.id,
        left: Math.round(pos.mx - w / 2),
        top: Math.round(pos.my - h + 4),
        width: w,
        height: h,
      });
    }
    setSnowmanHandles(next);
  };

  // Sync Dark/Light mode
  useEffect(() => {
    const root = document.documentElement;
    const syncTheme = () => setIsDark(root.classList.contains('dark'));
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  // Sync prefers-reduced-motion
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Keep pill geometry synced with resize/scroll
  useEffect(() => {
    const measurePill = () => {
      const el = anchorRef.current?.parentElement;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      stateRef.current.pillRect =
        rect.width >= 40 && rect.height >= 20 ? rect : null;
      if (stateRef.current.builtSnowmen.length > 0) {
        syncHandlesRef.current();
      }
    };

    measurePill();
    const parentEl = anchorRef.current?.parentElement;
    let ro = null;
    if (parentEl && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measurePill);
      ro.observe(parentEl);
    }
    window.addEventListener('resize', measurePill, { passive: true });
    window.addEventListener('scroll', measurePill, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measurePill);
      window.removeEventListener('scroll', measurePill);
    };
  }, []);

  // Main Canvas Render & Physics Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const st = stateRef.current;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resizeCanvas = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (st.builtSnowmen.length > 0) {
        syncHandlesRef.current();
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas, { passive: true });

    const totalEntities = () =>
      st.flakes.length +
      st.snowballs.length +
      st.particles.length +
      st.impacts.length;

    const spawnFlake = (randomY = false) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      let x = Math.random() * vw;

      // Bias a portion of fresh flakes toward the navbar pill (and especially any scooped gaps)
      if (!randomY && st.pillRect && Math.random() < 0.6) {
        const deficitIndices = [];
        for (let idx = 3; idx < RIM_SAMPLES - 3; idx++) {
          if (st.snowHeight[idx] < st.baseProfile[idx] - 0.35) {
            deficitIndices.push(idx);
          }
        }
        if (deficitIndices.length > 0 && Math.random() < 0.8) {
          const picked =
            deficitIndices[Math.floor(Math.random() * deficitIndices.length)];
          const u = picked / (RIM_SAMPLES - 1);
          x = st.pillRect.left + u * st.pillRect.width + (Math.random() - 0.5) * 26;
        } else {
          x =
            st.pillRect.left +
            12 +
            Math.random() * Math.max(20, st.pillRect.width - 24);
        }
      }

      return {
        x,
        y: randomY ? Math.random() * vh : -4 - Math.random() * 28,
        r: 1.5 + Math.random() * 2.0,
        vy: 0.72 + Math.random() * 0.68,
        swayAmp: 0.22 + Math.random() * 0.42,
        swayFreq: 0.0012 + Math.random() * 0.0016,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.38 + Math.random() * 0.4,
      };
    };

    // Seed gentle initial falling flakes
    if (enableSnowfall && !reducedMotionRef.current && st.flakes.length === 0) {
      const initialCount = Math.min(
        window.innerWidth < 640 ? 16 : MAX_SNOWFLAKES,
        MAX_SNOWFLAKES
      );
      for (let i = 0; i < initialCount; i++) {
        st.flakes.push(spawnFlake(true));
      }
    }

    const drawSnowRim = (rect, dark) => {
      const pts = [];
      for (let i = 0; i < RIM_SAMPLES; i++) {
        const u = i / (RIM_SAMPLES - 1);
        const x = rect.left + u * rect.width;
        const baseY = getPillTopY(x, rect);
        const h = st.snowHeight[i];
        pts.push({ x, baseY, topY: baseY - h, h });
      }

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].baseY);
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) {
          ctx.lineTo(pts[0].x, pts[0].topY);
        } else {
          const prev = pts[i - 1];
          const curr = pts[i];
          const mx = (prev.x + curr.x) / 2;
          const my = (prev.topY + curr.topY) / 2;
          ctx.quadraticCurveTo(prev.x, prev.topY, mx, my);
        }
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.topY);
      for (let i = pts.length - 1; i >= 0; i--) {
        const seat = Math.min(0.6, pts[i].h * 0.2);
        ctx.lineTo(pts[i].x, pts[i].baseY + seat);
      }
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, rect.top - 7, 0, rect.top + 8);
      if (dark) {
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(1, '#E0F2FE');
        ctx.shadowColor = 'rgba(224, 242, 254, 0.28)';
        ctx.shadowBlur = 4;
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 0.75;
        ctx.stroke();
      } else {
        grad.addColorStop(0, '#F0F9FF');
        grad.addColorStop(1, '#BAE6FD');
        ctx.shadowColor = 'rgba(14, 165, 233, 0.22)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetY = 1;
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.strokeStyle = 'rgba(14, 165, 233, 0.22)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
      ctx.restore();
    };

    const renderSnowmanFigure = (
      x,
      y,
      scale,
      rotation,
      dark,
      scarfColor = '#7C3AED'
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.rotate(rotation);

      const drawSphere = (cx, cy, r) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        const grad = ctx.createRadialGradient(
          -r * 0.3,
          cy - r * 0.3,
          r * 0.12,
          cx,
          cy,
          r
        );
        if (dark) {
          grad.addColorStop(0, '#FFFFFF');
          grad.addColorStop(0.8, '#E0F2FE');
          grad.addColorStop(1, '#BAE6FD');
        } else {
          grad.addColorStop(0, '#FFFFFF');
          grad.addColorStop(0.65, '#F0F9FF');
          grad.addColorStop(1, '#BAE6FD');
        }
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = dark
          ? 'rgba(255, 255, 255, 0.72)'
          : 'rgba(14, 165, 233, 0.34)';
        ctx.lineWidth = 0.7;
        ctx.stroke();
      };

      if (!dark) {
        ctx.shadowColor = 'rgba(14, 165, 233, 0.22)';
        ctx.shadowBlur = 3;
        ctx.shadowOffsetY = 1;
      } else {
        ctx.shadowColor = 'rgba(224, 242, 254, 0.28)';
        ctx.shadowBlur = 3;
      }

      // Tiny twig arms
      ctx.save();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = dark ? '#CBD5E1' : '#64748B';
      ctx.lineWidth = 0.75;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-3.2, -4.4);
      ctx.lineTo(-5.5, -6.1);
      ctx.moveTo(3.2, -4.4);
      ctx.lineTo(5.4, -5.8);
      ctx.stroke();
      ctx.restore();

      // Body & Head spheres
      drawSphere(0, -3.4, 3.7);
      drawSphere(0, -8.5, 2.55);

      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      // Cozy Scarf
      ctx.strokeStyle = scarfColor;
      ctx.lineWidth = 1.45;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-2.1, -6.2);
      ctx.lineTo(2.1, -6.2);
      ctx.moveTo(1.2, -6.2);
      ctx.lineTo(2.3, -4.4);
      ctx.stroke();

      // Tiny eyes
      ctx.fillStyle = '#09070F';
      ctx.beginPath();
      ctx.arc(-0.95, -9.0, 0.45, 0, Math.PI * 2);
      ctx.arc(0.65, -9.0, 0.45, 0, Math.PI * 2);
      ctx.fill();

      // Tiny carrot nose
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(-0.2, -8.45);
      ctx.lineTo(-2.25, -8.15);
      ctx.lineTo(-0.2, -7.8);
      ctx.closePath();
      ctx.fill();

      // Mini top hat with Ice Cyan band
      ctx.fillStyle = dark ? '#1E1B4B' : '#09070F';
      ctx.fillRect(-2.7, -11.3, 5.4, 0.9);
      ctx.fillRect(-1.75, -13.6, 3.5, 2.3);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-1.75, -11.9, 3.5, 0.6);

      ctx.restore();
    };

    const drawSnowman = (rect, dark, now, rm) => {
      if (rect.width < 110) return;
      const sx = rect.right - Math.max(11, Math.min(18, rect.width * 0.05));
      const idx = Math.round(((sx - rect.left) / rect.width) * (RIM_SAMPLES - 1));
      const clampedIdx = Math.max(0, Math.min(RIM_SAMPLES - 1, idx));
      const snowLift = st.snowHeight[clampedIdx] * 0.65;
      const baseY = getPillTopY(sx, rect) - snowLift;
      const scale = Math.min(1.45, Math.max(1.05, (baseY - 1.5) / 14.0));

      // Gentle sway + subtle wobble if user scoops snow nearby
      const sway = rm ? 0 : Math.sin(now * 0.0018) * 0.045;
      const snowDip = Math.max(0, st.baseProfile[clampedIdx] - st.snowHeight[clampedIdx]);
      const extraTilt = rm ? 0 : Math.min(0.22, snowDip * 0.045) * Math.sin(now * 0.012);

      renderSnowmanFigure(sx, baseY + 0.5, scale, sway + extraTilt, dark, '#7C3AED');
    };

    const drawBottomSnow = (vw, vh, dark) => {
      const pts = [];
      for (let i = 0; i < BOTTOM_SAMPLES; i++) {
        const u = i / (BOTTOM_SAMPLES - 1);
        const x = u * vw;
        const h = st.bottomSnowHeight[i];
        pts.push({ x, topY: vh - h });
      }

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, vh + 2);
      ctx.lineTo(pts[0].x, pts[0].topY);
      for (let i = 1; i < pts.length; i++) {
        const prev = pts[i - 1];
        const curr = pts[i];
        const mx = (prev.x + curr.x) / 2;
        const my = (prev.topY + curr.topY) / 2;
        ctx.quadraticCurveTo(prev.x, prev.topY, mx, my);
      }
      ctx.lineTo(vw, pts[pts.length - 1].topY);
      ctx.lineTo(vw, vh + 2);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, vh - 14, 0, vh);
      if (dark) {
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(0.55, '#E0F2FE');
        grad.addColorStop(1, '#BAE6FD');
        ctx.shadowColor = 'rgba(224, 242, 254, 0.25)';
        ctx.shadowBlur = 5;
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      } else {
        grad.addColorStop(0, '#F0F9FF');
        grad.addColorStop(1, '#BAE6FD');
        ctx.shadowColor = 'rgba(14, 165, 233, 0.24)';
        ctx.shadowBlur = 5;
        ctx.shadowOffsetY = -1;
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.strokeStyle = 'rgba(14, 165, 233, 0.24)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawSnowball = (
      x,
      y,
      radius,
      rotation,
      vertices,
      dark,
      alpha = 1,
      vx = 0,
      vy = 0
    ) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);

      // Subtle motion stretch along fall vector
      const speed = Math.hypot(vx, vy);
      if (speed > 2) {
        const angle = Math.atan2(vy, vx);
        const stretch = Math.min(1.18, 1 + (speed - 2) * 0.014);
        ctx.rotate(angle);
        ctx.scale(stretch, 1 / Math.sqrt(stretch));
        ctx.rotate(-angle);
      }

      ctx.rotate(rotation);

      ctx.beginPath();
      const n = vertices.length;
      for (let i = 0; i < n; i++) {
        const angle = (i / n) * Math.PI * 2;
        const r = radius * vertices[i];
        const vx = Math.cos(angle) * r;
        const vy = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();

      const grad = ctx.createRadialGradient(
        -radius * 0.3,
        -radius * 0.3,
        radius * 0.15,
        0,
        0,
        radius
      );
      if (dark) {
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(0.75, '#E0F2FE');
        grad.addColorStop(1, '#BAE6FD');
        ctx.shadowColor = 'rgba(224, 242, 254, 0.35)';
        ctx.shadowBlur = 6;
      } else {
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(0.65, '#E0F2FE');
        grad.addColorStop(1, '#7DD3FC');
        ctx.shadowColor = 'rgba(14, 165, 233, 0.28)';
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 2;
      }
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = dark
        ? 'rgba(255, 255, 255, 0.65)'
        : 'rgba(14, 165, 233, 0.35)';
      ctx.lineWidth = 0.85;
      ctx.stroke();
      ctx.restore();
    };

    const drawTrajectoryArc = (drag, dark) => {
      const { vx, vy } = computeReleaseVelocity(drag);
      ctx.save();
      let sx = drag.x;
      let sy = drag.y;
      let svx = vx;
      let svy = vy;

      for (let step = 1; step <= 12; step++) {
        svy += GRAVITY;
        sx += svx;
        sy += svy;
        if (step % 1 === 0) {
          const dotAlpha = Math.max(0.08, 0.55 - step * 0.04);
          ctx.fillStyle = dark
            ? `rgba(224, 242, 254, ${dotAlpha})`
            : `rgba(14, 165, 233, ${dotAlpha})`;
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(1.2, 2.6 - step * 0.12), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    };

    const spawnSplatParticles = (x, y, ballVx, radius = 10) => {
      const count = 10 + Math.floor(Math.random() * 5); // 10–14
      const room = Math.max(0, MAX_ACTIVE_ENTITIES - totalEntities());
      const toSpawn = Math.min(count, room);

      for (let i = 0; i < toSpawn; i++) {
        const spread = (Math.random() - 0.5) * 7.2 + ballVx * 0.25;
        st.particles.push({
          x,
          y: y - 1,
          vx: spread,
          vy: -(1.8 + Math.random() * 4.4),
          r: 1.4 + Math.random() * 2.2,
          alpha: 0.9,
          decay: 0.024 + Math.random() * 0.015,
          iceTint: Math.random() > 0.45,
        });
      }

      if (totalEntities() < MAX_ACTIVE_ENTITIES) {
        st.impacts.push({
          x,
          y,
          r: radius * 0.7,
          maxR: radius * 2.6,
          alpha: 0.55,
        });
      }
    };

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now) => {
      const rawDt = (now - lastTime) / 16.6667;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.5), 1.8);

      const dark = themeRef.current;
      const rm = reducedMotionRef.current;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      ctx.clearRect(0, 0, vw, vh);

      // Gently re-Measure pill in case layout shifted
      const parentEl = anchorRef.current?.parentElement;
      if (parentEl) {
        const rect = parentEl.getBoundingClientRect();
        st.pillRect = rect.width >= 40 && rect.height >= 20 ? rect : null;
      }

      if (!rm && enableSnowfall) {
        // Ensure target falling flake count stays capped
        const targetFlakes = vw < 640 ? 16 : MAX_SNOWFLAKES;
        while (
          st.flakes.length < targetFlakes &&
          totalEntities() < MAX_ACTIVE_ENTITIES
        ) {
          st.flakes.push(spawnFlake(false));
        }

        // Update & draw falling snowflakes
        for (let i = st.flakes.length - 1; i >= 0; i--) {
          const f = st.flakes[i];
          f.y += f.vy * dt;
          f.x += Math.sin(now * f.swayFreq + f.phase) * f.swayAmp * dt;

          if (f.x < -8) f.x = vw + 6;
          if (f.x > vw + 8) f.x = -6;

          // Replenish navbar snow rim when falling flakes touch the pill top
          if (
            st.pillRect &&
            f.x >= st.pillRect.left + 8 &&
            f.x <= st.pillRect.right - 8
          ) {
            const idx = Math.round(
              ((f.x - st.pillRect.left) / st.pillRect.width) *
                (RIM_SAMPLES - 1)
            );
            const clampedIdx = Math.max(0, Math.min(RIM_SAMPLES - 1, idx));
            const surfaceY =
              getPillTopY(f.x, st.pillRect) - st.snowHeight[clampedIdx];

            if (f.y >= surfaceY - 2 && f.y <= surfaceY + 8) {
              for (let k = -4; k <= 4; k++) {
                const ni = clampedIdx + k;
                if (ni < 0 || ni >= RIM_SAMPLES) continue;
                const falloff = Math.exp(-(k * k) / 4.2);
                const maxCap = Math.min(6.9, st.baseProfile[ni]);
                st.snowHeight[ni] = Math.min(
                  maxCap,
                  st.snowHeight[ni] + 1.55 * falloff
                );
              }
              st.flakes[i] = spawnFlake(false);
              continue;
            }
          }

          // Replenish bottom snow bank when falling flakes touch the bottom floor
          const bIdx = Math.max(
            0,
            Math.min(BOTTOM_SAMPLES - 1, Math.round((f.x / vw) * (BOTTOM_SAMPLES - 1)))
          );
          const bottomFloorY = vh - st.bottomSnowHeight[bIdx];
          if (f.y >= bottomFloorY - 1) {
            for (let k = -3; k <= 3; k++) {
              const ni = bIdx + k;
              if (ni < 0 || ni >= BOTTOM_SAMPLES) continue;
              const falloff = Math.exp(-(k * k) / 3.8);
              st.bottomSnowHeight[ni] = Math.min(
                st.bottomBaseProfile[ni],
                st.bottomSnowHeight[ni] + 0.9 * falloff
              );
            }
            st.flakes[i] = spawnFlake(false);
            continue;
          }

          const fadeBottom = f.y > vh * 0.72 ? Math.max(0, (vh - f.y) / (vh * 0.28)) : 1;
          ctx.save();
          ctx.globalAlpha = f.alpha * fadeBottom;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          if (dark) {
            ctx.fillStyle = '#FFFFFF';
            ctx.shadowColor = 'rgba(224, 242, 254, 0.35)';
            ctx.shadowBlur = 2;
          } else {
            ctx.fillStyle = '#BAE6FD';
            ctx.strokeStyle = 'rgba(14, 165, 233, 0.3)';
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
          ctx.fill();
          ctx.restore();
        }

        // Smoothly settle fresh frost & snow back into any scooped rim gaps after a brief pause
        if (!st.drag.active && now - st.lastCarveAt > 750) {
          for (let idx = 0; idx < RIM_SAMPLES; idx++) {
            const targetH = st.baseProfile[idx];
            if (st.snowHeight[idx] < targetH) {
              st.snowHeight[idx] = Math.min(
                targetH,
                st.snowHeight[idx] + 0.03 * dt
              );
            }
          }
        }
        // Smoothly settle fresh frost & snow back into any scooped bottom snow gaps
        if (!st.drag.active && now - st.lastBottomCarveAt > 750) {
          for (let idx = 0; idx < BOTTOM_SAMPLES; idx++) {
            const targetH = st.bottomBaseProfile[idx];
            if (st.bottomSnowHeight[idx] < targetH) {
              st.bottomSnowHeight[idx] = Math.min(
                targetH,
                st.bottomSnowHeight[idx] + 0.035 * dt
              );
            }
          }
        }
      }

      // Draw resting bottom snow bank, user-crafted bottom snowmen, top snow rim & mascot snowman
      drawBottomSnow(vw, vh, dark);

      if (st.pillRect) {
        drawSnowRim(st.pillRect, dark);
        drawSnowman(st.pillRect, dark, now, rm);
      }

      // Render user-crafted snowmen (on bottom snow bank or navbar rim)
      for (let i = 0; i < st.builtSnowmen.length; i++) {
        const m = st.builtSnowmen[i];
        if (!rm && m.pop < 1) {
          m.pop = Math.min(1, m.pop + 0.08 * dt);
        }
        const bounce = m.pop < 1 ? Math.sin(m.pop * Math.PI * 0.72) * 1.15 : 1;
        const sway = rm ? 0 : Math.sin(now * 0.0016 + m.tiltPhase) * 0.04;
        const tilt = sway + (m.crackTilt || 0);
        const pos = computeSnowmanCoords(m, vw, vh);
        if (pos) {
          renderSnowmanFigure(
            pos.mx,
            pos.my + 0.5,
            pos.scale * bounce,
            tilt,
            dark,
            m.scarfColor
          );
        }
      }

      if (!rm) {
        // Draw held snowball (or transformed snowman preview) + roll charge ring + trajectory arc
        if (st.drag.active) {
          const dragDist = Math.hypot(
            st.drag.x - st.drag.startX,
            st.drag.y - st.drag.startY
          );
          const showTrajectory =
            st.drag.source === 'top'
              ? dragDist > 10 || st.drag.y > (st.pillRect?.top ?? 0) + 6
              : st.drag.source === 'bottom'
              ? st.drag.y < vh - 46
              : dragDist > 14;

          if (showTrajectory) {
            drawTrajectoryArc(st.drag, dark);
          }

          if (st.drag.isSnowman) {
            const heldScale = st.drag.snowmanScale || MIN_BUILT_SNOWMAN_SCALE;
            renderSnowmanFigure(
              st.drag.x,
              st.drag.y + heldScale * 4.5,
              heldScale,
              Math.max(-0.24, Math.min(0.24, (st.drag.x - st.drag.lastX) * 0.02)),
              dark,
              st.drag.scarfColor
            );
          } else {
            drawSnowball(
              st.drag.x,
              st.drag.y,
              st.drag.radius,
              0,
              st.drag.vertices,
              dark
            );

            // Subtle roll-to-snowman charge ring while rolling in snow
            const rollProgress = Math.min(
              1,
              st.drag.packedMass / SNOWMAN_ROLL_THRESHOLD
            );
            if (rollProgress > 0.12) {
              ctx.save();
              ctx.beginPath();
              ctx.arc(
                st.drag.x,
                st.drag.y,
                st.drag.radius + 4,
                -Math.PI / 2,
                -Math.PI / 2 + rollProgress * Math.PI * 2
              );
              ctx.strokeStyle =
                rollProgress > 0.72
                  ? '#7C3AED'
                  : dark
                  ? 'rgba(56, 189, 248, 0.85)'
                  : 'rgba(14, 165, 233, 0.85)';
              ctx.lineWidth = 1.6;
              ctx.lineCap = 'round';
              ctx.stroke();
              ctx.restore();
            }
          }
        }

        // Update & draw thrown/falling snowballs with motion wake & frost trail
        for (let i = st.snowballs.length - 1; i >= 0; i--) {
          const b = st.snowballs[i];
          if (!b.trail) b.trail = [];
          b.trail.push({ x: b.x, y: b.y, r: b.radius });
          if (b.trail.length > 5) b.trail.shift();

          b.vy += GRAVITY * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.rotation += b.vr * dt;

          // Shed subtle trailing powder flakes while falling
          if (
            Math.random() < 0.45 &&
            st.particles.length < 20 &&
            totalEntities() < MAX_ACTIVE_ENTITIES
          ) {
            st.particles.push({
              x: b.x + (Math.random() - 0.5) * b.radius,
              y: b.y - b.radius * 0.3,
              vx: -b.vx * 0.15 + (Math.random() - 0.5) * 0.8,
              vy: -Math.min(1.2, b.vy * 0.12) + Math.random() * 0.4,
              r: 1.0 + Math.random() * 1.1,
              alpha: 0.72,
              decay: 0.036,
              iceTint: Math.random() > 0.4,
            });
          }

          // Check projectile collision against placed snowmen (smash/destroy on hit!)
          let hitSnowman = false;
          for (let j = st.builtSnowmen.length - 1; j >= 0; j--) {
            const m = st.builtSnowmen[j];
            const mPos = computeSnowmanCoords(m, vw, vh);
            if (!mPos) continue;
            const centerY = mPos.my - mPos.scale * 6.2;
            const hitR = mPos.scale * 5.0 + b.radius;
            if (Math.hypot(b.x - mPos.mx, b.y - centerY) <= hitR) {
              const speed = Math.hypot(b.vx, b.vy);
              const dmg =
                b.isSnowman || b.radius >= 12 || speed >= 6.5 ? 2 : 1;
              m.hp = (m.hp ?? 2) - dmg;
              hitSnowman = true;

              if (m.hp <= 0) {
                st.builtSnowmen.splice(j, 1);
                destroySnowman(
                  mPos.mx,
                  mPos.my,
                  mPos.scale,
                  m.scarfColor,
                  b.vx
                );
                syncHandlesRef.current();
              } else {
                m.crackTilt = (b.vx >= 0 ? 1 : -1) * 0.16;
                m.pop = 0.28;
                spawnFrostSparkle(mPos.mx, centerY, 5);
              }
              break;
            }
          }

          if (hitSnowman) {
            const impactX = b.x;
            const impactY = b.y;
            const impactVx = b.vx;
            const bScale = b.scale || 1.8;
            const wasSnowman = Boolean(b.isSnowman);
            const scarfColor = b.scarfColor || '#7C3AED';
            st.snowballs.splice(i, 1);
            if (wasSnowman) {
              destroySnowman(impactX, impactY, bScale, scarfColor, impactVx);
            } else {
              spawnSplatParticles(impactX, impactY, impactVx, b.radius);
            }
            continue;
          }

          const bIdxImpact = Math.max(
            0,
            Math.min(BOTTOM_SAMPLES - 1, Math.round((b.x / vw) * (BOTTOM_SAMPLES - 1)))
          );
          const groundY = vh - Math.max(4, st.bottomSnowHeight[bIdxImpact] * 0.7);
          const collisionRadius = b.isSnowman
            ? Math.max(8, (b.scale || 1.8) * 5)
            : b.radius;
          if (b.y + collisionRadius >= groundY) {
            const impactX = Math.max(20, Math.min(vw - 20, b.x));
            const impactVx = b.vx;
            const impactVy = b.vy;
            const impactSpeed = Math.hypot(impactVx, impactVy);
            const impactRadius = b.radius;
            const wasSnowman = Boolean(b.isSnowman);
            const bScale = b.scale || MIN_BUILT_SNOWMAN_SCALE;
            const scarfColor = b.scarfColor || '#7C3AED';
            st.snowballs.splice(i, 1);

            if (wasSnowman) {
              // Fast slam or already damaged snowman shatters cleanly on impact!
              if (impactSpeed > 9.5 || (b.hp ?? 2) <= 1) {
                destroySnowman(impactX, groundY, bScale, scarfColor, impactVx);
              } else {
                addBuiltSnowman('bottom', impactX, scarfColor, bScale, b.hp ?? 2);
                spawnFrostSparkle(impactX, groundY - 4, 7);
              }
            } else {
              spawnSplatParticles(impactX, groundY, impactVx, impactRadius);
              // Leave a tiny mound where snowball landed
              for (let k = -2; k <= 2; k++) {
                const ni = bIdxImpact + k;
                if (ni < 0 || ni >= BOTTOM_SAMPLES) continue;
                const falloff = Math.exp(-(k * k) / 2.6);
                st.bottomSnowHeight[ni] = Math.min(
                  st.bottomBaseProfile[ni] * 1.22,
                  st.bottomSnowHeight[ni] + 1.15 * falloff
                );
              }
            }
            continue;
          }

          if (b.x < -60 || b.x > vw + 60) {
            st.snowballs.splice(i, 1);
            continue;
          }

          // Render faint falling motion streak behind the snowball
          for (let t = 0; t < b.trail.length; t++) {
            const pt = b.trail[t];
            const ratio = (t + 1) / (b.trail.length + 1);
            ctx.save();
            ctx.globalAlpha = ratio * 0.16;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.r * (0.45 + ratio * 0.35), 0, Math.PI * 2);
            ctx.fillStyle = dark ? '#E0F2FE' : '#7DD3FC';
            ctx.fill();
            ctx.restore();
          }

          if (b.isSnowman) {
            const fScale = b.scale || MIN_BUILT_SNOWMAN_SCALE;
            renderSnowmanFigure(
              b.x,
              b.y + fScale * 4,
              fScale,
              b.rotation * 0.35,
              dark,
              b.scarfColor
            );
          } else {
            drawSnowball(
              b.x,
              b.y,
              b.radius,
              b.rotation,
              b.vertices,
              dark,
              1,
              b.vx,
              b.vy
            );
          }
        }

        // Update & draw snow crumbs and splat particles
        for (let i = st.particles.length - 1; i >= 0; i--) {
          const p = st.particles[i];
          p.vy += GRAVITY * 0.55 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.alpha -= p.decay * dt;

          if (p.alpha <= 0.02 || p.y > vh + 12) {
            st.particles.splice(i, 1);
            continue;
          }

          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          if (p.kind === 'hat') {
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot || 0);
            const hs = p.scale || 1.2;
            ctx.scale(hs, hs);
            ctx.fillStyle = dark ? '#1E1B4B' : '#09070F';
            ctx.fillRect(-3.2, -0.5, 6.4, 1.1);
            ctx.fillRect(-2.1, -3.2, 4.2, 2.7);
            ctx.fillStyle = '#38BDF8';
            ctx.fillRect(-2.1, -1.2, 4.2, 0.7);
          } else if (p.kind === 'carrot') {
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot || 0);
            const cs = p.scale || 1.2;
            ctx.scale(cs, cs);
            ctx.fillStyle = '#F97316';
            ctx.beginPath();
            ctx.moveTo(0, -1.2);
            ctx.lineTo(-3.2, 0);
            ctx.lineTo(0, 1.2);
            ctx.closePath();
            ctx.fill();
          } else if (p.kind === 'scarf') {
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot || 0);
            const ss = p.scale || 1.2;
            ctx.scale(ss, ss);
            ctx.fillStyle = p.color || '#7C3AED';
            ctx.fillRect(-3.5, -1, 7, 2);
          } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            if (dark) {
              ctx.fillStyle = p.iceTint ? '#BAE6FD' : '#FFFFFF';
            } else {
              ctx.fillStyle = p.iceTint ? '#7DD3FC' : '#E0F2FE';
              ctx.strokeStyle = 'rgba(14, 165, 233, 0.25)';
              ctx.lineWidth = 0.5;
              ctx.stroke();
            }
            ctx.fill();
          }
          if (p.vr) p.rot = (p.rot || 0) + p.vr * dt;
          ctx.restore();
        }

        // Update & draw frosted ground impact ripples
        for (let i = st.impacts.length - 1; i >= 0; i--) {
          const imp = st.impacts[i];
          imp.r += ((imp.maxR - imp.r) * 0.18 + 0.6) * dt;
          imp.alpha -= 0.032 * dt;
          if (imp.alpha <= 0.02) {
            st.impacts.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = imp.alpha;
          ctx.beginPath();
          ctx.ellipse(imp.x, imp.y, imp.r, imp.r * 0.32, 0, 0, Math.PI * 2);
          ctx.strokeStyle = dark ? '#E0F2FE' : '#0EA5E9';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.restore();
        }
      }

      if (!rm) {
        rafId = window.requestAnimationFrame(frame);
      }
    };

    if (reducedMotion) {
      frame(performance.now());
    } else {
      rafId = window.requestAnimationFrame(frame);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [enableSnowfall, reducedMotion]);

  const addBuiltSnowman = (
    location,
    x,
    scarfColor,
    scale = MIN_BUILT_SNOWMAN_SCALE,
    hp = 2
  ) => {
    const st = stateRef.current;
    const vw = window.innerWidth || 1;
    let u = x / vw;
    if (location === 'rim' && st.pillRect && st.pillRect.width > 0) {
      u = Math.max(0.08, Math.min(0.86, (x - st.pillRect.left) / st.pillRect.width));
    } else {
      u = Math.max(0.02, Math.min(0.98, x / vw));
    }

    const maxCount =
      location === 'bottom' ? MAX_BUILT_BOTTOM_SNOWMEN : MAX_BUILT_RIM_SNOWMEN;
    const existingOfType = st.builtSnowmen.filter((m) => m.location === location);
    if (existingOfType.length >= maxCount) {
      const oldestIdx = st.builtSnowmen.findIndex((m) => m.location === location);
      if (oldestIdx !== -1) st.builtSnowmen.splice(oldestIdx, 1);
    }

    st.builtSnowmen.push({
      id: `${Date.now()}-${Math.random()}`,
      location,
      u,
      scale: Math.max(MIN_BUILT_SNOWMAN_SCALE, Math.min(MAX_BUILT_SNOWMAN_SCALE, scale)),
      scarfColor,
      hp,
      crackTilt: hp < 2 ? 0.14 : 0,
      tiltPhase: Math.random() * Math.PI * 2,
      pop: 0.15,
    });
    syncHandlesRef.current();
  };

  const destroySnowman = (x, y, scale, scarfColor, impactVx = 0) => {
    const st = stateRef.current;
    const activeTotal =
      st.flakes.length +
      st.snowballs.length +
      st.particles.length +
      st.impacts.length;
    const room = Math.max(0, MAX_ACTIVE_ENTITIES - activeTotal);

    const debrisList = [
      { kind: 'hat', dy: -scale * 11, scale: Math.max(1.0, scale * 0.68) },
      { kind: 'carrot', dy: -scale * 8, scale: Math.max(1.0, scale * 0.68) },
      {
        kind: 'scarf',
        dy: -scale * 6,
        scale: Math.max(1.0, scale * 0.68),
        color: scarfColor,
      },
    ];

    let spawned = 0;
    for (const d of debrisList) {
      if (spawned >= room) break;
      st.particles.push({
        kind: d.kind,
        color: d.color,
        scale: d.scale,
        x,
        y: y + d.dy,
        vx: (Math.random() - 0.5) * 5.2 + impactVx * 0.35,
        vy: -(2.6 + Math.random() * 3.8),
        rot: (Math.random() - 0.5) * 0.5,
        vr: (Math.random() - 0.5) * 0.24,
        r: 2,
        alpha: 1,
        decay: 0.016,
      });
      spawned += 1;
    }

    const burst = Math.min(12, Math.max(0, room - spawned));
    for (let i = 0; i < burst; i++) {
      st.particles.push({
        x: x + (Math.random() - 0.5) * scale * 5,
        y: y - Math.random() * scale * 9,
        vx: (Math.random() - 0.5) * 7.5 + impactVx * 0.3,
        vy: -(1.5 + Math.random() * 5.0),
        r: 1.6 + Math.random() * Math.min(3.2, scale * 1.1),
        alpha: 0.95,
        decay: 0.022 + Math.random() * 0.014,
        iceTint: Math.random() > 0.45,
      });
    }

    if (room > 0) {
      st.impacts.push({
        x,
        y,
        r: scale * 3.5,
        maxR: scale * 9.5,
        alpha: 0.6,
      });
    }

    const vw = window.innerWidth || 1;
    const vh = window.innerHeight || 1;
    if (y >= vh - 60) {
      const bIdx = Math.max(
        0,
        Math.min(BOTTOM_SAMPLES - 1, Math.round((x / vw) * (BOTTOM_SAMPLES - 1)))
      );
      for (let k = -4; k <= 4; k++) {
        const ni = bIdx + k;
        if (ni < 0 || ni >= BOTTOM_SAMPLES) continue;
        const falloff = Math.exp(-(k * k) / 4.2);
        st.bottomSnowHeight[ni] = Math.min(
          st.bottomBaseProfile[ni] * 1.28,
          st.bottomSnowHeight[ni] + Math.min(3.2, scale * 1.1) * falloff
        );
      }
    }
  };

  const spawnFrostSparkle = (x, y, count = 8) => {
    const st = stateRef.current;
    const activeTotal =
      st.flakes.length +
      st.snowballs.length +
      st.particles.length +
      st.impacts.length;
    const toSpawn = Math.min(count, Math.max(0, MAX_ACTIVE_ENTITIES - activeTotal));
    for (let i = 0; i < toSpawn; i++) {
      const a = (i / Math.max(1, toSpawn)) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 1.4 + Math.random() * 2.2;
      st.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 0.8,
        r: 1.3 + Math.random() * 1.4,
        alpha: 0.95,
        decay: 0.032,
        iceTint: i % 2 === 0,
      });
    }
  };

  const computeReleaseVelocity = (drag) => {
    const now = performance.now();
    const recent = drag.samples.filter((s) => now - s.t <= 95);
    let vx = 0;
    let vy = 0;

    if (recent.length >= 2) {
      const first = recent[0];
      const last = recent[recent.length - 1];
      const dtFrames = Math.max(1, (last.t - first.t) / 16.6667);
      vx = ((last.x - first.x) / dtFrames) * 0.85;
      vy = ((last.y - first.y) / dtFrames) * 0.85;
    }

    vx = Math.max(-14, Math.min(14, vx));
    if (drag.source === 'bottom') {
      // Allow upward playful hop when tossed from bottom snow bank
      vy = vy < -0.6 ? Math.max(-10.5, vy) : -5.5;
    } else {
      // Clamp horizontal speed and give gentle initial release fall downward off navbar
      vy = Math.max(1.8, Math.min(18, vy));
    }
    return { vx, vy };
  };

  const carveBankSegment = (arr, samples, minX, maxX, x0, x1, maxScoop = 1.65) => {
    const width = maxX - minX;
    if (width <= 0) return 0;

    let scooped = 0;
    const steps = Math.max(1, Math.ceil(Math.abs(x1 - x0) / 6));
    for (let s = 0; s <= steps; s++) {
      const px = x0 + ((x1 - x0) * s) / steps;
      if (px < minX || px > maxX) continue;
      const centerIdx = Math.round(((px - minX) / width) * (samples - 1));

      for (let k = -3; k <= 3; k++) {
        const idx = centerIdx + k;
        if (idx < 0 || idx >= samples) continue;
        const factor = Math.exp(-(k * k) / 3.4);
        const take = Math.min(arr[idx], maxScoop * factor);
        if (take > 0.02) {
          arr[idx] -= take;
          scooped += take;
        }
      }
    }
    return scooped;
  };

  const carveSnowAlongSegment = (x0, x1) => {
    const st = stateRef.current;
    const rect = st.pillRect;
    if (!rect || rect.width <= 0) return 0;
    const scooped = carveBankSegment(
      st.snowHeight,
      RIM_SAMPLES,
      rect.left,
      rect.right,
      x0,
      x1,
      1.65
    );
    if (scooped > 0) st.lastCarveAt = performance.now();
    return scooped;
  };

  const carveBottomSnowAlongSegment = (x0, x1) => {
    const st = stateRef.current;
    const vw = window.innerWidth || 0;
    const scooped = carveBankSegment(
      st.bottomSnowHeight,
      BOTTOM_SAMPLES,
      0,
      vw,
      x0,
      x1,
      2.1
    );
    if (scooped > 0) st.lastBottomCarveAt = performance.now();
    return scooped;
  };

  const spawnDragCrumb = (x, y) => {
    const st = stateRef.current;
    const activeTotal =
      st.flakes.length + st.snowballs.length + st.particles.length;
    if (activeTotal >= MAX_ACTIVE_ENTITIES) return;

    st.particles.push({
      x: x + (Math.random() - 0.5) * 10,
      y: y + 2,
      vx: (Math.random() - 0.5) * 1.8,
      vy: 0.6 + Math.random() * 1.4,
      r: 1.0 + Math.random() * 1.2,
      alpha: 0.85,
      decay: 0.032,
      iceTint: Math.random() > 0.5,
    });
  };

  const bindDragSession = () => {
    const st = stateRef.current;
    setIsDragging(true);
    document.body.style.cursor = 'grabbing';

    const onMove = (ev) => {
      if (ev.pointerId !== st.drag.pointerId || !st.drag.active) return;
      const nx = ev.clientX;
      const ny = ev.clientY;
      const now = performance.now();
      const vhNow = window.innerHeight;
      const dist = Math.hypot(nx - st.drag.lastX, ny - st.drag.lastY);

      // Carve and pack when rolling along top navbar rim OR bottom snow bank
      const onTopRim =
        st.pillRect &&
        ny <= st.pillRect.top + 28 &&
        ny >= st.pillRect.top - 22 &&
        nx >= st.pillRect.left &&
        nx <= st.pillRect.right;
      const onBottomSnow = ny >= vhNow - 48;

      if (onTopRim || onBottomSnow) {
        const scooped = onTopRim
          ? carveSnowAlongSegment(st.drag.lastX, nx)
          : carveBottomSnowAlongSegment(st.drag.lastX, nx);

        if (dist > 0.8) {
          const dtMs = Math.min(80, Math.max(0, now - (st.drag.lastRollTick || now)));
          st.drag.rollTimeMs += dtMs;
          st.drag.lastRollTick = now;
        }

        st.drag.packedMass += scooped * 0.85 + Math.min(dist * 0.14, 2.5);
        st.drag.radius = Math.min(
          MAX_SNOWBALL_RADIUS,
          MIN_SNOWBALL_RADIUS + st.drag.packedMass * 0.36
        );

        // Rolling duration in snow dynamically determines the snowman's final size!
        st.drag.snowmanScale = Math.min(
          MAX_BUILT_SNOWMAN_SCALE,
          MIN_BUILT_SNOWMAN_SCALE + Math.max(0, (st.drag.rollTimeMs - 650) / 1000) * 0.58
        );

        if (!st.drag.isSnowman && st.drag.packedMass >= SNOWMAN_ROLL_THRESHOLD) {
          st.drag.isSnowman = true;
          spawnFrostSparkle(nx, ny, 8);
        }

        if (dist > 3 && Math.random() > 0.35) {
          spawnDragCrumb(nx, ny);
        }
      } else {
        st.drag.lastRollTick = now;
      }

      st.drag.x = nx;
      st.drag.y = ny;
      st.drag.lastX = nx;
      st.drag.lastY = ny;
      st.drag.samples.push({ x: nx, y: ny, t: now });
      if (st.drag.samples.length > 12) st.drag.samples.shift();
    };

    const onEnd = (ev) => {
      if (ev.pointerId !== st.drag.pointerId) return;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
      document.body.style.cursor = '';
      setIsDragging(false);

      if (!st.drag.active) return;

      const vhNow = window.innerHeight;
      const pxEnd = st.drag.x;
      const pyEnd = st.drag.y;
      const distMoved = Math.hypot(pxEnd - st.drag.startX, pyEnd - st.drag.startY);
      const scale = st.drag.snowmanScale || MIN_BUILT_SNOWMAN_SCALE;

      // Single tap / poke on an existing placed snowman damages & destroys it on 2nd tap!
      if (st.drag.fromExisting && distMoved < 7) {
        const nextHp = (st.drag.hp ?? 2) - 1;
        if (nextHp <= 0) {
          destroySnowman(pxEnd, pyEnd, scale, st.drag.scarfColor, 0);
        } else {
          const nearRim = st.pillRect && pyEnd <= st.pillRect.top + 42;
          addBuiltSnowman(
            nearRim ? 'rim' : 'bottom',
            pxEnd,
            st.drag.scarfColor,
            scale,
            nextHp
          );
          spawnFrostSparkle(pxEnd, pyEnd - scale * 4, 5);
        }
        st.drag.active = false;
        st.drag.pointerId = null;
        return;
      }

      const { vx, vy } = computeReleaseVelocity(
        st.drag.fromExisting ? { ...st.drag, source: 'bottom' } : st.drag
      );
      const releaseSpeed = Math.hypot(vx, vy);

      // If rolled/moved Snowman is placed gently near bottom snow or navbar rim, plant it!
      if (st.drag.isSnowman) {
        const nearBottom = pyEnd >= vhNow - 68 && (!st.drag.fromExisting || releaseSpeed < 7.5);
        const nearRim =
          st.pillRect &&
          pyEnd <= st.pillRect.top + 36 &&
          pxEnd >= st.pillRect.left + 12 &&
          pxEnd <= st.pillRect.right - 12 &&
          (!st.drag.fromExisting || releaseSpeed < 7.5);

        if (nearBottom) {
          addBuiltSnowman(
            'bottom',
            pxEnd,
            st.drag.scarfColor,
            scale,
            st.drag.hp ?? 2
          );
          spawnFrostSparkle(pxEnd, vhNow - 10, 7);
          st.drag.active = false;
          st.drag.pointerId = null;
          return;
        }
        if (nearRim) {
          addBuiltSnowman(
            'rim',
            pxEnd,
            st.drag.scarfColor,
            scale,
            st.drag.hp ?? 2
          );
          spawnFrostSparkle(pxEnd, st.pillRect.top, 6);
          st.drag.active = false;
          st.drag.pointerId = null;
          return;
        }
      }

      const activeTotal =
        st.flakes.length +
        st.snowballs.length +
        st.particles.length +
        st.impacts.length;
      if (activeTotal < MAX_ACTIVE_ENTITIES) {
        st.snowballs.push({
          x: pxEnd,
          y: pyEnd,
          radius: st.drag.radius,
          vx,
          vy,
          rotation: 0,
          vr: vx * 0.035 + (Math.random() - 0.5) * 0.08,
          vertices: st.drag.vertices,
          isSnowman: st.drag.isSnowman,
          scale,
          hp: st.drag.hp ?? 2,
          scarfColor: st.drag.scarfColor,
          trail: [],
        });
      }
      st.drag.active = false;
      st.drag.pointerId = null;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
  };

  const startSnowDrag = (e, source) => {
    if (e.button !== 0 || reducedMotionRef.current) return;
    const st = stateRef.current;
    if (source === 'top' && !st.pillRect) return;

    e.preventDefault();
    e.stopPropagation();

    const px = e.clientX;
    const py = e.clientY;
    const initialScoop =
      source === 'top'
        ? carveSnowAlongSegment(px - 4, px + 4)
        : carveBottomSnowAlongSegment(px - 4, px + 4);

    const scarfColor = SCARF_COLORS[st.scarfIdx % SCARF_COLORS.length];
    st.scarfIdx += 1;

    const now = performance.now();
    st.drag = {
      active: true,
      source,
      pointerId: e.pointerId,
      startX: px,
      startY: py,
      x: px,
      y: py,
      lastX: px,
      lastY: py,
      radius: Math.min(
        MAX_SNOWBALL_RADIUS,
        MIN_SNOWBALL_RADIUS + initialScoop * 0.22
      ),
      packedMass: initialScoop,
      rollTimeMs: 0,
      lastRollTick: now,
      snowmanScale: MIN_BUILT_SNOWMAN_SCALE,
      isSnowman: false,
      fromExisting: false,
      hp: 2,
      scarfColor,
      vertices: makeSnowballVertices(),
      samples: [{ x: px, y: py, t: now }],
    };

    bindDragSession();
  };

  const grabBuiltSnowman = (e, snowmanId) => {
    if (e.button !== 0 || reducedMotionRef.current) return;
    const st = stateRef.current;
    const idx = st.builtSnowmen.findIndex((m) => m.id === snowmanId);
    if (idx === -1) return;

    e.preventDefault();
    e.stopPropagation();

    const m = st.builtSnowmen[idx];
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pos = computeSnowmanCoords(m, vw, vh);
    st.builtSnowmen.splice(idx, 1);
    syncHandlesRef.current();

    const px = e.clientX;
    const py = e.clientY;
    const now = performance.now();
    const scale = pos?.scale || m.scale || MIN_BUILT_SNOWMAN_SCALE;
    const inferredRollMs =
      650 + ((scale - MIN_BUILT_SNOWMAN_SCALE) / 0.58) * 1000;

    st.drag = {
      active: true,
      source: m.location === 'rim' ? 'top' : 'bottom',
      pointerId: e.pointerId,
      startX: px,
      startY: py,
      x: px,
      y: py,
      lastX: px,
      lastY: py,
      radius: MAX_SNOWBALL_RADIUS,
      packedMass: SNOWMAN_ROLL_THRESHOLD + 6,
      rollTimeMs: Math.max(0, inferredRollMs),
      lastRollTick: now,
      snowmanScale: scale,
      isSnowman: true,
      fromExisting: true,
      hp: m.hp ?? 2,
      scarfColor: m.scarfColor,
      vertices: makeSnowballVertices(),
      samples: [{ x: px, y: py, t: now }],
    };

    bindDragSession();
  };

  return (
    <>
      {/* Zero-layout anchor inside the floating navbar pill + subtle inner corner frost */}
      <div
        ref={anchorRef}
        aria-hidden="true"
        className="absolute inset-0 rounded-full overflow-hidden pointer-events-none select-none"
      >
        {/* Subtle inner left corner frost */}
        <svg
          viewBox="0 0 28 48"
          className="absolute left-0 inset-y-0 h-full w-7"
          preserveAspectRatio="none"
        >
          <defs>
            <radialGradient id={leftFrostId} cx="0%" cy="45%" r="88%">
              <stop
                offset="0%"
                stopColor={isDark ? '#E0F2FE' : '#BAE6FD'}
                stopOpacity={isDark ? '0.24' : '0.32'}
              />
              <stop
                offset="52%"
                stopColor={isDark ? '#FFFFFF' : '#E0F2FE'}
                stopOpacity={isDark ? '0.07' : '0.12'}
              />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="0" y="0" width="28" height="48" fill={`url(#${leftFrostId})`} />
          {FROST_DOTS_LEFT.map((dot, idx) => (
            <circle
              key={idx}
              cx={dot.cx}
              cy={dot.cy}
              r={dot.r}
              fill={isDark ? '#FFFFFF' : '#7DD3FC'}
              fillOpacity={dot.o * (isDark ? 0.5 : 0.42)}
            />
          ))}
        </svg>

        {/* Subtle inner right corner frost */}
        <svg
          viewBox="0 0 28 48"
          className="absolute right-0 inset-y-0 h-full w-7 scale-x-[-1]"
          preserveAspectRatio="none"
        >
          <defs>
            <radialGradient id={rightFrostId} cx="0%" cy="45%" r="88%">
              <stop
                offset="0%"
                stopColor={isDark ? '#E0F2FE' : '#BAE6FD'}
                stopOpacity={isDark ? '0.24' : '0.32'}
              />
              <stop
                offset="52%"
                stopColor={isDark ? '#FFFFFF' : '#E0F2FE'}
                stopOpacity={isDark ? '0.07' : '0.12'}
              />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="0" y="0" width="28" height="48" fill={`url(#${rightFrostId})`} />
          {FROST_DOTS_LEFT.map((dot, idx) => (
            <circle
              key={idx}
              cx={dot.cx}
              cy={dot.cy}
              r={dot.r}
              fill={isDark ? '#FFFFFF' : '#7DD3FC'}
              fillOpacity={dot.o * (isDark ? 0.5 : 0.42)}
            />
          ))}
        </svg>
      </div>

      {/* Targeted 12px grab strip strictly along top snow rim (keeps buttons 100% clickable) */}
      {!reducedMotion && (
        <div
          ref={stripRef}
          aria-hidden="true"
          onPointerDown={(e) => startSnowDrag(e, 'top')}
          title="Drag along snow to roll a snowball — keep rolling to build a snowman!"
          style={{
            position: 'absolute',
            top: '-6px',
            left: '16px',
            right: '16px',
            height: '12px',
            zIndex: 25,
            cursor: isDragging ? 'grabbing' : 'grab',
            touchAction: 'none',
          }}
        />
      )}

      {/* Viewport Snow Canvas + Bottom Snow Grab Strip (strictly within z-40 layer) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <>
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              className="fixed inset-0 z-40 pointer-events-none"
            />
            {!reducedMotion && (
              <div
                ref={bottomStripRef}
                aria-hidden="true"
                onPointerDown={(e) => startSnowDrag(e, 'bottom')}
                title="Drag along bottom snow to roll a snowball — keep rolling to build a snowman!"
                style={{
                  position: 'fixed',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: '10px',
                  zIndex: 40,
                  cursor: isDragging ? 'grabbing' : 'grab',
                  touchAction: 'none',
                }}
              />
            )}
            {!reducedMotion &&
              snowmanHandles.map((h) => (
                <div
                  key={h.id}
                  aria-hidden="true"
                  onPointerDown={(e) => grabBuiltSnowman(e, h.id)}
                  title="Drag to play/throw snowman, or double-poke / smash it!"
                  style={{
                    position: 'fixed',
                    left: `${h.left}px`,
                    top: `${h.top}px`,
                    width: `${h.width}px`,
                    height: `${h.height}px`,
                    zIndex: 40,
                    cursor: isDragging ? 'grabbing' : 'grab',
                    touchAction: 'none',
                  }}
                />
              ))}
          </>,
          document.body
        )}
    </>
  );
}

export default NavbarSnowOverlay;
