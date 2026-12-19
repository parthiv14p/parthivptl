/**
 * Interactive Hero Portrait Cursor Color-Fill Lens:
 * - Pre-renders a semantic multi-zone colorized offscreen buffer from /images/parthiv-hero.png
 *   (warm bronze skin tones, crisp ivory teeth, polarized Ray-Ban sheen, sapphire puffer + gold zip)
 * - Strictly clips color compositing to non-transparent portrait silhouette pixels
 * - Reveals color seamlessly under the gliding cursor brush + lingering fade trail
 * - Clicking/tapping triggers a full-portrait color shockwave wash
 */
const smoothstep = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

const lerp = (a, b, t) => a + (b - a) * t;

const mixRgb = (c1, c2, t) => [
  lerp(c1[0], c2[0], t),
  lerp(c1[1], c2[1], t),
  lerp(c1[2], c2[2], t),
];

function buildColorizedBuffer(img) {
  const scale = Math.min(1, 640 / Math.max(1, img.naturalWidth));
  const w = Math.max(240, Math.round(img.naturalWidth * scale));
  const h = Math.max(216, Math.round(img.naturalHeight * scale));

  const buf = document.createElement('canvas');
  buf.width = w;
  buf.height = h;
  const ctx = buf.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  for (let py = 0; py < h; py++) {
    const v = py / h;
    for (let px = 0; px < w; px++) {
      const i = (py * w + px) * 4;
      const a = d[i + 3];
      if (a < 8) continue;

      const u = px / w;
      const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const t = y / 255;

      // Anatomical zone smooth weights tuned to parthiv-hero.png
      const teethW =
        (1 - smoothstep(0.02, 0.055, Math.hypot((u - 0.454) * 0.88, (v - 0.436) * 2.1))) *
        smoothstep(155, 200, y);
      const lipW =
        (1 - smoothstep(0.032, 0.068, Math.hypot((u - 0.452) * 0.88, (v - 0.437) * 1.45))) *
        (1 - teethW) *
        smoothstep(78, 120, y);

      const leftLens =
        1 - smoothstep(0.038, 0.062, Math.hypot((u - 0.402) * 0.9, (v - 0.335) * 1.35));
      const rightLens =
        1 - smoothstep(0.038, 0.064, Math.hypot((u - 0.506) * 0.9, (v - 0.335) * 1.35));
      const glassesW = Math.min(1, leftLens + rightLens) * (1 - smoothstep(24, 48, y));

      const neckDrop = Math.exp(-Math.pow((u - 0.535) / 0.065, 2)) * 0.11;
      const faceMask =
        (1 - smoothstep(0.49 + neckDrop, 0.57 + neckDrop, v)) *
        (1 - smoothstep(0.22, 0.3, Math.abs(u - 0.49)));
      const throatMask =
        v > 0.52 && v < 0.62 && u > 0.495 && u < 0.605 ? smoothstep(94, 130, y) : 0;
      const skinRegion = Math.max(faceMask, throatMask);
      const hairMask = (1 - smoothstep(0.23, 0.3, v)) * (1 - smoothstep(42, 72, y));
      const jacketW = smoothstep(0.48, 0.55, v) * (1 - smoothstep(0.32, 0.72, skinRegion));

      let skin;
      if (t < 0.48) {
        skin = mixRgb([72, 40, 28], [182, 124, 90], t / 0.48);
      } else {
        skin = mixRgb([182, 124, 90], [244, 200, 166], (t - 0.48) / 0.52);
      }

      const cheekDist = Math.min(
        Math.hypot(u - 0.385, v - 0.395),
        Math.hypot(u - 0.555, v - 0.395)
      );
      const cheekW = (1 - smoothstep(0.025, 0.085, cheekDist)) * smoothstep(95, 175, y);
      skin = mixRgb(skin, [224, 134, 114], cheekW * 0.16);

      const lipCol = mixRgb([124, 54, 48], [198, 118, 108], Math.min(1, t * 1.32));
      const teethCol = [248, 245, 238];

      const sheen = Math.max(0, Math.sin((u * 16 + v * 12) * Math.PI) * 0.5 + 0.5);
      const lensCol = mixRgb(
        [12, 18, 28],
        mixRgb([28, 96, 112], [232, 178, 48], sheen),
        smoothstep(10, 44, y) * 0.9
      );

      let jacket;
      if (t < 0.34) {
        jacket = mixRgb([12, 18, 32], [30, 52, 94], t / 0.34);
      } else {
        jacket = mixRgb([30, 52, 94], [114, 152, 214], (t - 0.34) / 0.66);
      }

      const zipProx = Math.exp(-Math.pow((u - 0.595) / 0.042, 2)) * smoothstep(0.55, 0.88, v);
      if (zipProx > 0.15 && t > 0.32) {
        jacket = mixRgb(jacket, [254, 212, 68], zipProx * smoothstep(0.32, 0.7, t));
      }

      const hairCol = mixRgb([14, 12, 12], [62, 46, 36], Math.min(1, t * 2.4));

      let out = mixRgb(hairCol, skin, smoothstep(46, 78, y));
      out = mixRgb(out, jacket, jacketW);
      out = mixRgb(out, hairCol, hairMask * 0.88);
      out = mixRgb(out, lensCol, glassesW);
      out = mixRgb(out, lipCol, lipW * 0.62);
      out = mixRgb(out, teethCol, teethW * 0.96);

      d[i] = Math.round(Math.max(0, Math.min(255, out[0])));
      d[i + 1] = Math.round(Math.max(0, Math.min(255, out[1])));
      d[i + 2] = Math.round(Math.max(0, Math.min(255, out[2])));
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return buf;
}

export function initHeroColorLens() {
  const frame = document.querySelector('[data-hero-portrait-frame]');
  const img = frame?.querySelector('.hero-portrait-img');
  const canvas = frame?.querySelector('[data-hero-color-canvas]');
  if (!frame || !img || !canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let colorBuffer = null;
  let maskCanvas = null;
  let maskCtx = null;
  let rafId = null;
  let isHovered = false;
  let curX = 0.5;
  let curY = 0.45;
  let smoothX = 0.5;
  let smoothY = 0.45;
  let hoverBlend = 0;
  let lastStampTime = 0;

  const brushDrops = [];
  const ripples = [];
  const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function initBuffers() {
    if (colorBuffer || !img.complete || img.naturalWidth === 0) return;
    colorBuffer = buildColorizedBuffer(img);
    if (!colorBuffer) return;

    canvas.width = colorBuffer.width;
    canvas.height = colorBuffer.height;

    maskCanvas = document.createElement('canvas');
    maskCanvas.width = colorBuffer.width;
    maskCanvas.height = colorBuffer.height;
    maskCtx = maskCanvas.getContext('2d');
  }

  function ensureRenderLoop() {
    if (!rafId && colorBuffer) {
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  function addDrop(nx, ny, radiusFrac = 0.16, strength = 0.95) {
    if (brushDrops.length > 26) brushDrops.shift();
    brushDrops.push({ nx, ny, radiusFrac, strength, life: 1 });
  }

  function renderFrame(now) {
    rafId = null;
    if (!colorBuffer || !maskCtx) return;

    const w = canvas.width;
    const h = canvas.height;
    const reduced = prefersReduced();

    smoothX += (curX - smoothX) * (reduced ? 0.35 : 0.24);
    smoothY += (curY - smoothY) * (reduced ? 0.35 : 0.24);
    hoverBlend += ((isHovered ? 1 : 0) - hoverBlend) * (reduced ? 0.25 : 0.14);

    // Clear composite buffers
    maskCtx.clearRect(0, 0, w, h);

    // 1. Live active cursor color lens halo
    if (hoverBlend > 0.015) {
      const cx = smoothX * w;
      const cy = smoothY * h;
      const r = w * 0.21 * (0.78 + hoverBlend * 0.22);
      const grad = maskCtx.createRadialGradient(cx, cy, r * 0.22, cx, cy, r);
      grad.addColorStop(0, `rgba(255,255,255,${Math.min(1, hoverBlend * 1.05).toFixed(3)})`);
      grad.addColorStop(0.58, `rgba(255,255,255,${(hoverBlend * 0.72).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      maskCtx.fillStyle = grad;
      maskCtx.beginPath();
      maskCtx.arc(cx, cy, r, 0, Math.PI * 2);
      maskCtx.fill();
    }

    // 2. Lingering brushed color trail along pointer sweep
    for (let i = brushDrops.length - 1; i >= 0; i--) {
      const drop = brushDrops[i];
      drop.life -= reduced ? 0.08 : 0.022;
      if (drop.life <= 0) {
        brushDrops.splice(i, 1);
        continue;
      }
      const cx = drop.nx * w;
      const cy = drop.ny * h;
      const r = w * drop.radiusFrac * (0.82 + drop.life * 0.24);
      const alpha = Math.pow(drop.life, 1.35) * drop.strength;
      const grad = maskCtx.createRadialGradient(cx, cy, r * 0.12, cx, cy, r);
      grad.addColorStop(0, `rgba(255,255,255,${alpha.toFixed(3)})`);
      grad.addColorStop(0.62, `rgba(255,255,255,${(alpha * 0.52).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      maskCtx.fillStyle = grad;
      maskCtx.beginPath();
      maskCtx.arc(cx, cy, r, 0, Math.PI * 2);
      maskCtx.fill();
    }

    // 3. Expanding click/tap full-portrait color wash wave
    for (let i = ripples.length - 1; i >= 0; i--) {
      const wave = ripples[i];
      wave.progress += reduced ? 0.08 : 0.024;
      if (wave.progress >= 1) {
        ripples.splice(i, 1);
        continue;
      }
      const easeOut = 1 - Math.pow(1 - wave.progress, 3);
      const fade = Math.sin(wave.progress * Math.PI);
      const cx = wave.nx * w;
      const cy = wave.ny * h;
      const r = Math.hypot(w, h) * easeOut * 1.15;
      const grad = maskCtx.createRadialGradient(cx, cy, Math.max(0, r * 0.2), cx, cy, Math.max(4, r));
      grad.addColorStop(0, `rgba(255,255,255,${Math.min(1, fade * 1.15).toFixed(3)})`);
      grad.addColorStop(0.75, `rgba(255,255,255,${(fade * 0.85).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      maskCtx.fillStyle = grad;
      maskCtx.beginPath();
      maskCtx.arc(cx, cy, r, 0, Math.PI * 2);
      maskCtx.fill();
    }

    // Composite colorized cutout strictly where mask > 0
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(maskCanvas, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.drawImage(colorBuffer, 0, 0);
    ctx.globalCompositeOperation = 'source-over';

    if (isHovered || hoverBlend > 0.02 || brushDrops.length > 0 || ripples.length > 0) {
      rafId = requestAnimationFrame(renderFrame);
    } else {
      ctx.clearRect(0, 0, w, h);
    }
  }

  function updateCoordsFromEvent(e) {
    const rect = frame.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    curX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    curY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
  }

  frame.addEventListener(
    'pointerenter',
    (e) => {
      initBuffers();
      isHovered = true;
      updateCoordsFromEvent(e);
      smoothX = curX;
      smoothY = curY;
      addDrop(curX, curY, 0.2, 0.92);
      ensureRenderLoop();
    },
    { passive: true }
  );

  frame.addEventListener(
    'pointermove',
    (e) => {
      initBuffers();
      isHovered = true;
      updateCoordsFromEvent(e);
      const now = performance.now();
      if (!prefersReduced() && now - lastStampTime > 26) {
        lastStampTime = now;
        addDrop(curX, curY, 0.16, 0.85);
      }
      ensureRenderLoop();
    },
    { passive: true }
  );

  frame.addEventListener('pointerleave', () => {
    isHovered = false;
    ensureRenderLoop();
  });

  frame.addEventListener('click', (e) => {
    initBuffers();
    updateCoordsFromEvent(e);
    ripples.push({ nx: curX, ny: curY, progress: 0.02 });
    ensureRenderLoop();
  });

  if (img.complete) {
    initBuffers();
  } else {
    img.addEventListener('load', initBuffers, { once: true });
  }
}
