/**
 * Lightweight 3D Spatial Projection Viewport for Page 04 (What I Do):
 * Renders real-time depth-sorted 3D geometry that smoothly morphs between
 * 4 modes (software cube lattice, 3D web torus constellation, AI neural mesh,
 * and architectural brand prism rings) with zero external bundle weight.
 * Automatically pauses via IntersectionObserver when scrolled off-screen.
 */
export function initSpatialCapabilitiesCanvas() {
  const canvas = document.querySelector('[data-cap-spatial]');
  const wrap = document.querySelector('[data-cap-stage]');
  const cards = Array.from(document.querySelectorAll('[data-cap-mode]'));
  const badgeEl = document.querySelector('[data-cap-stage-badge]');
  if (!canvas || !wrap || !cards.length) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 320;
  let height = 320;
  let dpr = 1;
  let isVisible = false;
  let rafId = null;

  let mode = 'software';
  let rotY = 0.5;
  let rotX = 0.3;
  let targetTiltX = 0;
  let targetTiltY = 0;
  let dragVelY = 0.008;
  let dragVelX = 0.003;
  let lastX = 0;
  let isDragging = false;
  let tick = 0;

  const LABELS = {
    software: { badge: 'Software Architecture', accent: '#fec504', color2: '#f7f5ee' },
    web: { badge: 'Interactive 3D Mesh', accent: '#fff0a6', color2: '#fec504' },
    ai: { badge: 'AI Neural Router', accent: '#38bdf8', color2: '#fec504' },
    brand: { badge: 'Brand Geometry', accent: '#f7f5ee', color2: '#fec504' },
  };

  function generateShape(type) {
    const pts = [];
    const edges = [];

    if (type === 'software') {
      // 3x3x3 Isometric Cube Lattice
      const vals = [-1, 0, 1];
      vals.forEach((x) => {
        vals.forEach((y) => {
          vals.forEach((z) => {
            pts.push({ x: x * 0.72, y: y * 0.72, z: z * 0.72, hi: x === 0 && y === 0 && z === 0 });
          });
        });
      });
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y, pts[i].z - pts[j].z);
          if (d < 0.76) edges.push([i, j]);
        }
      }
    } else if (type === 'web') {
      // 3D Torus Knot Ring Constellation
      const N = 42;
      for (let i = 0; i < N; i++) {
        const t = (i / N) * Math.PI * 2;
        const x = (0.72 + 0.34 * Math.cos(3 * t)) * Math.cos(2 * t);
        const y = (0.72 + 0.34 * Math.cos(3 * t)) * Math.sin(2 * t);
        const z = 0.42 * Math.sin(3 * t);
        pts.push({ x, y, z, hi: i % 4 === 0 });
        edges.push([i, (i + 1) % N]);
        if (i % 2 === 0) edges.push([i, (i + 7) % N]);
      }
    } else if (type === 'ai') {
      // Spherical Neural Mesh
      const N = 28;
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < N; i++) {
        const y = 1 - (i / (N - 1)) * 2;
        const r = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * i;
        pts.push({ x: Math.cos(theta) * r * 0.95, y: y * 0.95, z: Math.sin(theta) * r * 0.95, hi: i % 5 === 0 });
      }
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y, pts[i].z - pts[j].z);
          if (d < 0.98) edges.push([i, j]);
        }
      }
    } else {
      // Golden Ratio Dual-Ring & Octahedron Prism
      pts.push({ x: 0, y: -1.05, z: 0, hi: true }, { x: 0, y: 1.05, z: 0, hi: true });
      const R = 16;
      for (let i = 0; i < R; i++) {
        const a = (i / R) * Math.PI * 2;
        pts.push({ x: Math.cos(a) * 0.88, y: 0, z: Math.sin(a) * 0.88, hi: i % 4 === 0 });
        if (i % 4 === 0) {
          edges.push([0, 2 + i], [1, 2 + i]);
        }
        edges.push([2 + i, 2 + ((i + 1) % R)]);
      }
      for (let i = 0; i < R; i++) {
        const a = (i / R) * Math.PI * 2;
        const base = 2 + R;
        pts.push({ x: Math.cos(a) * 0.56, y: Math.sin(a) * 0.56, z: 0, hi: false });
        edges.push([base + i, base + ((i + 1) % R)]);
      }
    }

    return { pts, edges };
  }

  let currentShape = generateShape(mode);

  function setMode(nextMode) {
    if (!LABELS[nextMode] || mode === nextMode) return;
    mode = nextMode;
    currentShape = generateShape(nextMode);
    if (badgeEl) badgeEl.textContent = LABELS[nextMode].badge;
    cards.forEach((c) => c.classList.toggle('is-active', c.dataset.capMode === nextMode));
    dragVelY = 0.045;
  }

  cards.forEach((card) => {
    const m = card.dataset.capMode;
    card.addEventListener('pointerenter', () => setMode(m));
    card.addEventListener('click', () => setMode(m));
    card.addEventListener('focus', () => setMode(m));
  });

  function sizeCanvas() {
    const rect = wrap.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = Math.max(220, rect.width);
    height = Math.max(220, rect.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  sizeCanvas();
  window.addEventListener('resize', sizeCanvas, { passive: true });

  wrap.addEventListener('pointerdown', (e) => {
    isDragging = true;
    lastX = e.clientX;
  });

  window.addEventListener(
    'pointermove',
    (e) => {
      if (isDragging) {
        dragVelY = (e.clientX - lastX) * 0.008;
        lastX = e.clientX;
        return;
      }
      if (isVisible) {
        const rect = wrap.getBoundingClientRect();
        targetTiltY = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 0.4;
        targetTiltX = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 0.3;
      }
    },
    { passive: true }
  );

  window.addEventListener('pointerup', () => {
    isDragging = false;
  });

  const io = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0].isIntersecting;
      if (isVisible && !rafId) {
        rafId = requestAnimationFrame(render);
      } else if (!isVisible && rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
    { threshold: 0.05 }
  );
  io.observe(wrap);

  function render() {
    rafId = null;
    if (!isVisible) return;

    tick += 0.025;
    dragVelY += (0.008 - dragVelY) * 0.04;
    rotY += dragVelY + targetTiltY * 0.02;
    rotX += dragVelX + (targetTiltX - rotX) * 0.03;

    ctx.clearRect(0, 0, width, height);

    const cx = width * 0.5;
    const cy = height * 0.5;
    const scale = Math.min(width, height) * 0.32;
    const palette = LABELS[mode];

    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);

    const proj = currentShape.pts.map((p) => {
      const x1 = p.x * cosY - p.z * sinY;
      const z1 = p.x * sinY + p.z * cosY;
      const y2 = p.y * cosX - z1 * sinX;
      const z2 = p.y * sinX + z1 * cosX;
      const persp = 2.6 / (2.6 + z2);
      return {
        x: cx + x1 * scale * persp,
        y: cy + y2 * scale * persp,
        z: z2,
        scale: persp,
        hi: p.hi,
      };
    });

    // Batched wireframe edges
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    for (let i = 0; i < currentShape.edges.length; i++) {
      const [aIdx, bIdx] = currentShape.edges[i];
      const a = proj[aIdx];
      const b = proj[bIdx];
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
    ctx.stroke();

    // Glowing vertices sorted back-to-front
    for (let i = 0; i < proj.length; i++) {
      const p = proj[i];
      const alpha = Math.max(0.22, Math.min(0.98, 0.55 - p.z * 0.38));
      const r = (p.hi ? 4.2 : 2.5) * p.scale + (p.hi ? Math.sin(tick * 2 + i) * 0.7 : 0);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.hi ? palette.accent : palette.color2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.2, r), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    rafId = requestAnimationFrame(render);
  }
}
