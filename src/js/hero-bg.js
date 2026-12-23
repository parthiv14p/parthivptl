/**
 * Lightweight Interactive Architectural Grid behind the Hero portrait.
 * Uses preallocated Float32Array buffers (zero per-frame GC churn), caches rect geometry,
 * pauses cleanly when off-screen/hidden, and runs full 120fps on pointer sweep.
 */
export function initHeroBg() {
  const hero = document.querySelector('#hero');
  const canvas = document.querySelector('[data-hero-bg-canvas]');
  if (!hero || !canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let heroRect = hero.getBoundingClientRect();
  let width = 0;
  let height = 0;
  let dpr = 1;
  let cols = 0;
  let rows = 0;
  let spacing = 76;
  let ptX = new Float32Array(0);
  let ptY = new Float32Array(0);
  let ptI = new Float32Array(0);

  let pointerX = -9999;
  let pointerY = -9999;
  let smoothPx = -9999;
  let smoothPy = -9999;
  let isPointerInside = false;
  let isVisible = true;
  let isContentSkipped = false;
  let rafId = null;
  let time = 0;
  let idleFrameSkip = false;
  let scrollWarp = 0;
  let targetWarp = 0;

  function resize() {
    heroRect = hero.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = Math.max(320, heroRect.width);
    height = Math.max(480, heroRect.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    spacing = width < 768 ? 64 : 76;
    cols = Math.ceil(width / spacing) + 1;
    rows = Math.ceil(height / spacing) + 1;
    const total = (rows + 1) * (cols + 1);
    if (ptX.length < total) {
      ptX = new Float32Array(total);
      ptY = new Float32Array(total);
      ptI = new Float32Array(total);
    }
  }

  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(hero);

  hero.addEventListener(
    'pointermove',
    (e) => {
      pointerX = e.clientX - heroRect.left;
      pointerY = e.clientY - heroRect.top;
      if (!isPointerInside) {
        smoothPx = pointerX;
        smoothPy = pointerY;
        isPointerInside = true;
      }
      ensureLoop();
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
      else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
    { rootMargin: '150px', threshold: 0.01 }
  );
  io.observe(hero);

  hero.addEventListener('contentvisibilityautostatechange', (e) => {
    isContentSkipped = Boolean(e.skipped);
    if (!isContentSkipped) ensureLoop();
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) ensureLoop();
  });

  window.addEventListener('parthiv:scroll-vel', (e) => {
    targetWarp = Math.max(-28, Math.min(28, Number(e.detail?.vel || 0) * 0.015));
    if (isVisible) ensureLoop();
  });

  function ensureLoop() {
    if (!rafId && isVisible && !isContentSkipped && !document.hidden) {
      rafId = requestAnimationFrame(draw);
    }
  }

  function draw() {
    rafId = null;
    if (!isVisible || isContentSkipped || document.hidden) return;

    // Gentle idle throttling (~half refresh rate) when pointer isn't inside Hero
    if (!isPointerInside) {
      idleFrameSkip = !idleFrameSkip;
      if (idleFrameSkip) {
        rafId = requestAnimationFrame(draw);
        return;
      }
    }

    time += isPointerInside ? 0.014 : 0.022;
    scrollWarp += (targetWarp - scrollWarp) * 0.14;
    targetWarp *= 0.88;
    if (isPointerInside) {
      smoothPx += (pointerX - smoothPx) * 0.18;
      smoothPy += (pointerY - smoothPy) * 0.18;
    } else {
      const targetX = width * 0.5 + Math.cos(time * 0.65) * 90;
      const targetY = height * 0.48 + Math.sin(time * 0.5) * 45;
      smoothPx = smoothPx < 0 ? targetX : smoothPx + (targetX - smoothPx) * 0.06;
      smoothPy = smoothPy < 0 ? targetY : smoothPy + (targetY - smoothPy) * 0.06;
    }

    ctx.clearRect(0, 0, width, height);

    const stride = cols + 1;
    const influenceRadius = 200;

    for (let r = 0; r <= rows; r++) {
      const baseY = r * spacing;
      const rowOff = r * stride;
      for (let c = 0; c <= cols; c++) {
        let gx = c * spacing;
        const centerNorm = (gx / Math.max(1, width)) - 0.5;
        let gy = baseY + scrollWarp * (1 - Math.abs(centerNorm) * 1.4);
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
        const idx = rowOff + c;
        ptX[idx] = gx;
        ptY[idx] = gy;
        ptI[idx] = intensity;
      }
    }

    // Single batched grid path
    ctx.strokeStyle = 'rgba(13, 13, 13, 0.075)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let r = 0; r <= rows; r++) {
      const rowOff = r * stride;
      for (let c = 0; c < cols; c++) {
        const idx = rowOff + c;
        ctx.moveTo(ptX[idx], ptY[idx]);
        ctx.lineTo(ptX[idx + 1], ptY[idx + 1]);
      }
    }
    for (let c = 0; c <= cols; c++) {
      for (let r = 0; r < rows; r++) {
        const idx = r * stride + c;
        const nextIdx = idx + stride;
        ctx.moveTo(ptX[idx], ptY[idx]);
        ctx.lineTo(ptX[nextIdx], ptY[nextIdx]);
      }
    }
    ctx.stroke();

    // Batched intersection crosshairs near cursor or every 4th intersection
    ctx.strokeStyle = 'rgba(13, 13, 13, 0.28)';
    ctx.beginPath();
    for (let r = 0; r <= rows; r++) {
      const rowOff = r * stride;
      for (let c = 0; c <= cols; c++) {
        const idx = rowOff + c;
        const inten = ptI[idx];
        if (inten > 0.08 || (r + c) % 4 === 0) {
          const px = ptX[idx];
          const py = ptY[idx];
          const arm = 2.5 + inten * 3.5;
          ctx.moveTo(px - arm, py);
          ctx.lineTo(px + arm, py);
          ctx.moveTo(px, py - arm);
          ctx.lineTo(px, py + arm);
        }
      }
    }
    ctx.stroke();

    rafId = requestAnimationFrame(draw);
  }

  ensureLoop();
}
