import { prepare } from './quality.js';

/**
 * Interactive Studio Diorama Stage for Page 04 (What I Do):
 * Renders 4 bespoke interactive visual scenes (Layered Isometric Product Stack,
 * Kinetic Glass Viewport, Autonomous AI Agent Pipeline, and Golden-Ratio Brand System)
 * with pointer tilt parallax and drag interaction — zero wireframe mesh primitives.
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

  let webglCtrl = null;
  let webglLoading = false;
  let webglFailed = false;

  const maybeBootWebGL = () => {
    if (webglCtrl || webglLoading || webglFailed) return undefined;
    webglLoading = true;
    return import('./spatial-webgl.js')
      .then(({ mountSpatialWebGL }) => {
        const instance = mountSpatialWebGL({ wrap, fallbackCanvas: canvas, initialMode: mode });
        if (instance) {
          webglCtrl = instance;
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
          io.disconnect();
        } else {
          webglFailed = true;
        }
      })
      .catch(() => {
        webglFailed = true;
      });
  };

  let width = 360;
  let height = 360;
  let dpr = 1;
  let isVisible = false;
  let rafId = null;

  let mode = 'web';
  let t = 0;
  let pointerX = 0;
  let pointerY = 0;
  let targetPX = 0;
  let targetPY = 0;
  let dragAngle = 0;
  let dragVel = 0.004;
  let lastX = 0;
  let isDragging = false;

  const LABELS = {
    software: { badge: 'Layered Product Architecture', dot: '#fec504' },
    web: { badge: 'Kinetic Glass Viewport', dot: '#fff0a6' },
    ai: { badge: 'Autonomous Agent Pipeline', dot: '#38bdf8' },
    brand: { badge: 'Brand Identity System', dot: '#ffb703' },
  };

  const dotEl = wrap.querySelector('.spatial-dot');

  function setMode(nextMode) {
    if (!LABELS[nextMode] || mode === nextMode) return;
    mode = nextMode;
    if (badgeEl) badgeEl.textContent = LABELS[nextMode].badge;
    if (dotEl) {
      dotEl.style.background = LABELS[nextMode].dot;
      dotEl.style.boxShadow = `0 0 12px ${LABELS[nextMode].dot}`;
    }
    cards.forEach((c) => c.classList.toggle('is-active', c.dataset.capMode === nextMode));
    dragVel = 0.04;
    webglCtrl?.setMode(nextMode);
    maybeBootWebGL();
  }

  cards.forEach((card) => {
    const m = card.dataset.capMode;
    card.addEventListener('pointerenter', () => setMode(m));
    card.addEventListener('click', () => setMode(m));
    card.addEventListener('focus', () => setMode(m));
  });

  let wrapRect = wrap.getBoundingClientRect();

  function sizeCanvas() {
    wrapRect = wrap.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    // Layout size: the phone around it may be turning
    width = Math.max(240, wrap.clientWidth);
    height = Math.max(240, wrap.clientHeight);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  sizeCanvas();
  const ro = new ResizeObserver(sizeCanvas);
  ro.observe(wrap);

  wrap.addEventListener('pointerdown', (e) => {
    isDragging = true;
    lastX = e.clientX;
  });

  wrap.addEventListener('pointerenter', () => {
    wrapRect = wrap.getBoundingClientRect();
  });

  window.addEventListener(
    'pointermove',
    (e) => {
      if (isDragging) {
        dragVel = (e.clientX - lastX) * 0.008;
        lastX = e.clientX;
        return;
      }
      if (!isVisible || document.hidden) return;
      targetPX = Math.max(-1, Math.min(1, ((e.clientX - wrapRect.left) / Math.max(1, wrapRect.width) - 0.5) * 2));
      targetPY = Math.max(-1, Math.min(1, ((e.clientY - wrapRect.top) / Math.max(1, wrapRect.height) - 0.5) * 2));
    },
    { passive: true }
  );

  window.addEventListener('pointerup', () => {
    isDragging = false;
  });

  // Preload interactive Three.js 3D sculpture just before #capabilities enters view
  const preloadIo = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting) {
        maybeBootWebGL();
        preloadIo.disconnect();
      }
    },
    { rootMargin: '550px' }
  );
  preloadIo.observe(wrap);

  window.addEventListener('parthiv:webgl-impulse', (e) => {
    webglCtrl?.addImpulse(Number(e.detail?.vel || 0.015));
  });

  const io = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0].isIntersecting;
      if (isVisible) maybeBootWebGL();
      if (webglCtrl) return;
      if (isVisible && !rafId && !document.hidden) {
        wrapRect = wrap.getBoundingClientRect();
        rafId = requestAnimationFrame(render);
      } else if (!isVisible && rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
    { rootMargin: '140px', threshold: 0.02 }
  );
  io.observe(wrap);
  prepare(maybeBootWebGL); // on a phone it is built in a quiet moment, before anyone gets there

  document.addEventListener('visibilitychange', () => {
    if (webglCtrl) return;
    if (!document.hidden && isVisible && !rafId) {
      rafId = requestAnimationFrame(render);
    } else if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  });

  function roundRectPath(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function cubicPt(p0, p1, p2, p3, u) {
    const k = 1 - u;
    return {
      x: k * k * k * p0.x + 3 * k * k * u * p1.x + 3 * k * u * u * p2.x + u * u * u * p3.x,
      y: k * k * k * p0.y + 3 * k * k * u * p1.y + 3 * k * u * u * p2.y + u * u * u * p3.y,
    };
  }

  function drawSoftwareStack(cx, cy, s) {
    const layers = [
      { dy: -0.25 * s, title: 'CLIENT · REACT + VITE', fill: 'rgba(254, 197, 4, 0.16)', stroke: '#fec504', chip: '#fec504' },
      { dy: 0, title: 'API · PYTHON + FLASK', fill: 'rgba(247, 245, 238, 0.09)', stroke: 'rgba(247, 245, 238, 0.5)', chip: '#f7f5ee' },
      { dy: 0.25 * s, title: 'DATA · MYSQL + MONGODB', fill: 'rgba(56, 189, 248, 0.1)', stroke: 'rgba(56, 189, 248, 0.55)', chip: '#38bdf8' },
    ];

    // Vertical luminous data spine connecting all 3 tiers
    [-0.14 * s, 0.14 * s].forEach((ox, idx) => {
      const topY = cy - 0.25 * s;
      const botY = cy + 0.25 * s;
      ctx.strokeStyle = 'rgba(254, 197, 4, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + ox + pointerX * 8, topY);
      ctx.lineTo(cx + ox - pointerX * 8, botY);
      ctx.stroke();

      const p = ((t * 0.45 + idx * 0.5) % 1);
      const y = idx === 0 ? topY + (botY - topY) * p : botY - (botY - topY) * p;
      const x = cx + ox + pointerX * (8 - 16 * (idx === 0 ? p : 1 - p));
      ctx.fillStyle = idx === 0 ? '#fec504' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    const cardW = s * 0.78;
    const cardH = s * 0.16;
    layers.forEach((layer, idx) => {
      const floatY = Math.sin(t * 1.8 + idx * 1.1) * 4;
      const px = cx - cardW * 0.5 + pointerX * (1 - idx) * 10;
      const py = cy + layer.dy - cardH * 0.5 + floatY + pointerY * (1 - idx) * 6;

      ctx.save();
      roundRectPath(px, py, cardW, cardH, 12);
      ctx.fillStyle = '#0e0e13';
      ctx.fill();
      ctx.fillStyle = layer.fill;
      ctx.fill();
      ctx.strokeStyle = layer.stroke;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Status dot & clean label bar
      ctx.fillStyle = layer.chip;
      ctx.beginPath();
      ctx.arc(px + 18, py + cardH * 0.5, 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(247, 245, 238, 0.9)';
      ctx.font = `600 ${Math.max(10, Math.round(s * 0.036))}px "JetBrains Mono", monospace`;
      ctx.textBaseline = 'middle';
      ctx.fillText(layer.title, px + 32, py + cardH * 0.5 + 0.5);

      // Right signal pulse bar
      const barW = s * 0.1;
      roundRectPath(px + cardW - barW - 14, py + cardH * 0.5 - 3, barW, 6, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fill();
      const actW = barW * (0.45 + 0.4 * Math.sin(t * 2.5 + idx));
      roundRectPath(px + cardW - barW - 14, py + cardH * 0.5 - 3, actW, 6, 3);
      ctx.fillStyle = layer.chip;
      ctx.fill();
      ctx.restore();
    });
  }

  function drawWebGlassStage(cx, cy, s) {
    // Rich flowing multi-color kinetic gradient orbs behind glass card
    const orbs = [
      { x: cx - Math.cos(t * 0.9) * s * 0.18, y: cy - Math.sin(t * 0.7) * s * 0.15, r: s * 0.25, c: 'rgba(254, 197, 4, 0.34)' },
      { x: cx + Math.sin(t * 0.8) * s * 0.2, y: cy + Math.cos(t * 0.9) * s * 0.16, r: s * 0.22, c: 'rgba(56, 189, 248, 0.24)' },
      { x: cx + pointerX * 20, y: cy + pointerY * 20, r: s * 0.18, c: 'rgba(244, 114, 182, 0.2)' },
    ];
    orbs.forEach((o) => {
      const grad = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
      grad.addColorStop(0, o.c);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Floating Glass Viewport Window
    const w = s * 0.78;
    const h = s * 0.54;
    const x = cx - w * 0.5 + pointerX * 10;
    const y = cy - h * 0.5 + pointerY * 10 + Math.sin(t * 1.5) * 4;

    roundRectPath(x, y, w, h, 16);
    const panelGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    panelGrad.addColorStop(0, 'rgba(28, 28, 36, 0.84)');
    panelGrad.addColorStop(1, 'rgba(13, 13, 18, 0.92)');
    ctx.fillStyle = panelGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(254, 197, 4, 0.48)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Traffic light dots + sweep line
    ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x + 18 + i * 13, y + 18, 3.6, 0, Math.PI * 2);
      ctx.fill();
    });

    // Animated kinetic spline wave inside viewport
    ctx.beginPath();
    const waveLeft = x + 20;
    const waveRight = x + w - 20;
    const waveMidY = y + h * 0.54;
    for (let px = waveLeft; px <= waveRight; px += 4) {
      const n = (px - waveLeft) / (waveRight - waveLeft);
      const amp = Math.sin(n * Math.PI) * s * 0.085;
      const py = waveMidY + Math.sin(n * 8 - t * 3.2) * amp;
      if (px === waveLeft) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    const waveGrad = ctx.createLinearGradient(waveLeft, 0, waveRight, 0);
    waveGrad.addColorStop(0, '#38bdf8');
    waveGrad.addColorStop(0.5, '#fec504');
    waveGrad.addColorStop(1, '#f472b6');
    ctx.strokeStyle = waveGrad;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Secondary harmonic wave
    ctx.beginPath();
    for (let px = waveLeft; px <= waveRight; px += 4) {
      const n = (px - waveLeft) / (waveRight - waveLeft);
      const amp = Math.sin(n * Math.PI) * s * 0.045;
      const py = waveMidY + Math.cos(n * 6 + t * 2.4) * amp;
      if (px === waveLeft) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = 'rgba(247, 245, 238, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Caption bar inside glass preview
    roundRectPath(x + 20, y + h - 32, s * 0.24, 12, 6);
    ctx.fillStyle = '#fec504';
    ctx.fill();
    roundRectPath(x + 20 + s * 0.27, y + h - 32, s * 0.18, 12, 6);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fill();
  }

  function drawAiPipeline(cx, cy, s) {
    const inNode = { x: cx - s * 0.31, y: cy + pointerY * 5, label: 'WEB / WA', color: '#38bdf8' };
    const core = { x: cx + pointerX * 8, y: cy + pointerY * 8, label: 'AI AGENT', color: '#fec504' };
    const outTop = { x: cx + s * 0.31, y: cy - s * 0.18 - pointerY * 5, label: 'BOOKING', color: '#34d399' };
    const outBot = { x: cx + s * 0.31, y: cy + s * 0.18 + pointerY * 5, label: 'HANDOVER', color: '#c084fc' };

    const links = [
      { a: inNode, b: core, col: '#38bdf8' },
      { a: core, b: outTop, col: '#34d399' },
      { a: core, b: outBot, col: '#c084fc' },
    ];

    links.forEach((lk, i) => {
      const mx = (lk.a.x + lk.b.x) * 0.5;
      const p1 = { x: mx, y: lk.a.y };
      const p2 = { x: mx, y: lk.b.y };

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(lk.a.x, lk.a.y);
      ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, lk.b.x, lk.b.y);
      ctx.stroke();

      // Traveling signal orb
      const u = (t * 0.55 + i * 0.33) % 1;
      const orb = cubicPt(lk.a, p1, p2, lk.b, u);
      ctx.fillStyle = lk.col;
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, 4.4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Expanding center halo around AI CORE
    const pulseR = s * (0.12 + ((t * 0.35) % 0.14));
    ctx.strokeStyle = `rgba(254, 197, 4, ${Math.max(0, 0.55 - ((t * 0.35) % 0.14) * 3.8)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(core.x, core.y, pulseR, 0, Math.PI * 2);
    ctx.stroke();

    // Draw sleek node pills
    [inNode, core, outTop, outBot].forEach((n, idx) => {
      const bw = idx === 1 ? s * 0.25 : s * 0.22;
      const bh = idx === 1 ? s * 0.13 : s * 0.11;
      roundRectPath(n.x - bw * 0.5, n.y - bh * 0.5, bw, bh, bh * 0.5);
      ctx.fillStyle = '#0f131b';
      ctx.fill();
      ctx.strokeStyle = n.color;
      ctx.lineWidth = idx === 1 ? 2 : 1.4;
      ctx.stroke();

      ctx.fillStyle = '#f7f5ee';
      ctx.font = `600 ${Math.max(9, Math.round(s * 0.032))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(n.label, n.x, n.y + 0.5);
    });
    ctx.textAlign = 'start';
  }

  function drawBrandSystem(cx, cy, s) {
    // Rotating architectural Swiss proportion ring
    ctx.save();
    ctx.translate(cx + pointerX * 8, cy + pointerY * 8);
    ctx.rotate(dragAngle * 0.5);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.34, 0, Math.PI * 2);
    ctx.stroke();

    // Crosshairs
    ctx.strokeStyle = 'rgba(254, 197, 4, 0.22)';
    ctx.beginPath();
    ctx.moveTo(-s * 0.38, 0);
    ctx.lineTo(s * 0.38, 0);
    ctx.moveTo(0, -s * 0.38);
    ctx.lineTo(0, s * 0.38);
    ctx.stroke();

    // Golden-ratio overlapping editorial discs & prism bar
    ctx.fillStyle = '#fec504';
    ctx.beginPath();
    ctx.arc(-s * 0.07, -s * 0.05, s * 0.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(247, 245, 238, 0.92)';
    ctx.beginPath();
    ctx.arc(s * 0.11, s * 0.09, s * 0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s * 0.04, -s * 0.12, s * 0.08, 0, Math.PI * 2);
    ctx.stroke();

    // Floating brand palette dots on orbit rim
    const swatches = ['#fec504', '#f97316', '#38bdf8', '#f43f5e'];
    swatches.forEach((col, i) => {
      const a = (i / swatches.length) * Math.PI * 2 + t * 0.45;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * s * 0.34, Math.sin(a) * s * 0.34, 5.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function render() {
    rafId = null;
    if (!isVisible || document.hidden) return;

    t += 0.02;
    dragVel += (0.004 - dragVel) * 0.04;
    dragAngle += dragVel;
    pointerX += (targetPX - pointerX) * 0.08;
    pointerY += (targetPY - pointerY) * 0.08;

    ctx.clearRect(0, 0, width, height);
    const cx = width * 0.5;
    const cy = height * 0.48;
    const s = Math.min(width, height) * 0.94;

    if (mode === 'software') drawSoftwareStack(cx, cy, s);
    else if (mode === 'web') drawWebGlassStage(cx, cy, s);
    else if (mode === 'ai') drawAiPipeline(cx, cy, s);
    else drawBrandSystem(cx, cy, s);

    rafId = requestAnimationFrame(render);
  }
}
