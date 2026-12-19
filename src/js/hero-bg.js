/**
 * Lightweight Interactive Architectural Grid behind the Hero portrait.
 * Ambient rim warmth is handled cleanly in static CSS so the canvas only draws
 * batched grid vectors & crosshairs at locked 60/120fps and auto-pauses off-screen.
 */
export function initHeroBg() {
  const hero = document.querySelector('#hero');
  const canvas = document.querySelector('[data-hero-bg-canvas]');
  if (!hero || !canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let pointerX = -9999;
  let pointerY = -9999;
  let smoothPx = -9999;
  let smoothPy = -9999;
  let isPointerInside = false;
  let isVisible = true;
  let rafId = null;
  let time = 0;

  function resize() {
    const rect = hero.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = Math.max(320, rect.width);
    height = Math.max(480, rect.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });

  hero.addEventListener(
    'pointermove',
    (e) => {
      const rect = hero.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;
      if (!isPointerInside) {
        smoothPx = pointerX;
        smoothPy = pointerY;
        isPointerInside = true;
      }
    },
    { passive: true }
  );

  hero.addEventListener('pointerleave', () => {
    isPointerInside = false;
  });

  const io = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0].isIntersecting;
      if (isVisible) ensureLoop();
    },
    { threshold: 0.02 }
  );
  io.observe(hero);

  function ensureLoop() {
    if (!rafId && isVisible) {
      rafId = requestAnimationFrame(draw);
    }
  }

  function draw() {
    rafId = null;
    if (!isVisible) return;

    time += 0.014;
    if (isPointerInside) {
      smoothPx += (pointerX - smoothPx) * 0.14;
      smoothPy += (pointerY - smoothPy) * 0.14;
    } else {
      const targetX = width * 0.5 + Math.cos(time * 0.65) * 90;
      const targetY = height * 0.48 + Math.sin(time * 0.5) * 45;
      smoothPx = smoothPx < 0 ? targetX : smoothPx + (targetX - smoothPx) * 0.05;
      smoothPy = smoothPy < 0 ? targetY : smoothPy + (targetY - smoothPy) * 0.05;
    }

    ctx.clearRect(0, 0, width, height);

    const spacing = width < 768 ? 64 : 76;
    const cols = Math.ceil(width / spacing) + 1;
    const rows = Math.ceil(height / spacing) + 1;
    const influenceRadius = 200;

    const pts = [];
    for (let r = 0; r <= rows; r++) {
      const rowPts = [];
      for (let c = 0; c <= cols; c++) {
        let gx = c * spacing;
        let gy = r * spacing;

        const dx = gx - smoothPx;
        const dy = gy - smoothPy;
        const dist = Math.hypot(dx, dy);
        let intensity = 0;
        if (dist < influenceRadius && dist > 0.01) {
          intensity = 1 - dist / influenceRadius;
          const push = intensity * intensity * 22;
          gx += (dx / dist) * push;
          gy += (dy / dist) * push;
        }
        rowPts.push({ x: gx, y: gy, intensity });
      }
      pts.push(rowPts);
    }

    // Single batched grid path (warm gold architectural lines on obsidian canvas)
    ctx.strokeStyle = 'rgba(254, 197, 4, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.moveTo(pts[r][c].x, pts[r][c].y);
        ctx.lineTo(pts[r][c + 1].x, pts[r][c + 1].y);
      }
    }
    for (let c = 0; c <= cols; c++) {
      for (let r = 0; r < rows; r++) {
        ctx.moveTo(pts[r][c].x, pts[r][c].y);
        ctx.lineTo(pts[r + 1][c].x, pts[r + 1][c].y);
      }
    }
    ctx.stroke();

    // Batched intersection crosshairs near cursor or every 4th intersection
    ctx.strokeStyle = 'rgba(254, 197, 4, 0.34)';
    ctx.beginPath();
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        const pt = pts[r][c];
        if (pt.intensity > 0.08 || (r + c) % 4 === 0) {
          const arm = 2.5 + pt.intensity * 4;
          ctx.moveTo(pt.x - arm, pt.y);
          ctx.lineTo(pt.x + arm, pt.y);
          ctx.moveTo(pt.x, pt.y - arm);
          ctx.lineTo(pt.x, pt.y + arm);
        }
      }
    }
    ctx.stroke();

    rafId = requestAnimationFrame(draw);
  }

  ensureLoop();
}
