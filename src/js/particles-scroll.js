import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const STIPPLE_COUNT = 88;

/**
 * High-performance scroll-driven stipples (90 dots, zero ctx.save/restore churn)
 * flowing smoothly from "move with intent." onto Parthiv's dark shirt in About.
 */
export function initScrollParticles() {
  const canvas = document.querySelector('[data-particles-canvas]');
  const originEl = document.querySelector('[data-pixel-origin]');
  const deckEl = document.querySelector('[data-deck-viewport]');
  if (!canvas || !originEl || !deckEl) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let scrollProgress = 0;
  let pointerX = -9999;
  let pointerY = -9999;
  let time = 0;
  let rafId = null;

  let shirtAnchors = Array.from({ length: STIPPLE_COUNT }, (_, i) => {
    const a = i * 2.3999632;
    const rad = Math.sqrt((i + 0.5) / STIPPLE_COUNT);
    return {
      nx: 0.5 + Math.cos(a) * rad * 0.13,
      ny: 0.66 + Math.sin(a) * rad * 0.12,
    };
  });

  sampleShirtTargets('/images/parthiv-about-primary.jpg', STIPPLE_COUNT).then((sampled) => {
    if (sampled && sampled.length >= STIPPLE_COUNT) {
      shirtAnchors = sampled;
    }
  });

  const particles = Array.from({ length: STIPPLE_COUNT }, (_, i) => ({
    originNx: ((i * 37) % 100) / 100 - 0.5,
    originNy: (((i * 61) % 100) / 100 - 0.5) * 0.8,
    radius: 1.4 + (i % 3) * 0.45,
    phase: i * 1.43,
    curlFreq: 1.6 + (i % 5) * 0.45,
    curlAmp: 34 + (i % 7) * 16,
    stagger: (i / STIPPLE_COUNT) * 0.24,
    curX: 0,
    curY: 0,
    init: false,
  }));

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener(
    'pointermove',
    (e) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
    },
    { passive: true }
  );

  ScrollTrigger.create({
    trigger: originEl,
    start: 'top 76%',
    endTrigger: '#about',
    end: 'center 52%',
    scrub: true,
    onUpdate: (self) => {
      scrollProgress = self.progress;
      ensureLoop();
    },
    onLeave: () => {
      scrollProgress = 1;
      ensureLoop();
    },
    onEnterBack: () => ensureLoop(),
    onLeaveBack: () => {
      scrollProgress = 0;
      ctx.clearRect(0, 0, width, height);
    },
  });

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function shouldRender() {
    const oRect = originEl.getBoundingClientRect();
    const dRect = deckEl.getBoundingClientRect();
    return oRect.top < height + 100 && dRect.bottom > -120 && scrollProgress > 0.005;
  }

  function renderFrame() {
    rafId = null;
    if (!shouldRender()) {
      ctx.clearRect(0, 0, width, height);
      return;
    }

    time += 0.024;
    ctx.clearRect(0, 0, width, height);

    const oRect = originEl.getBoundingClientRect();
    const imgEl = deckEl.querySelector('.deck-card.is-front .about-figure') || deckEl;
    const imgRect = imgEl.getBoundingClientRect();

    const scale = Math.max(imgRect.width / 768, imgRect.height / 1024);
    const drawW = 768 * scale;
    const drawH = 1024 * scale;
    const drawLeft = imgRect.left + (imgRect.width - drawW) / 2;
    const drawTop = imgRect.top + (imgRect.height - drawH) / 2;

    const originCx = oRect.left + oRect.width / 2;
    const originCy = oRect.top + oRect.height / 2;

    const fadeIn = smoothstep(0.01, 0.1, scrollProgress);
    const fadeOut = 1 - smoothstep(height * 0.9, height * 1.15, -imgRect.top);
    const masterAlpha = Math.max(0, Math.min(1, fadeIn * fadeOut));

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const anchor = shirtAnchors[i % shirtAnchors.length];
      const localT = smoothstep(p.stagger, 0.72 + p.stagger, scrollProgress);

      const startX = originCx + p.originNx * Math.max(170, oRect.width * 0.95);
      const startY = originCy + p.originNy * Math.max(24, oRect.height);

      const endX = drawLeft + anchor.nx * drawW;
      const endY = drawTop + anchor.ny * drawH;

      const flightEnv = Math.sin(localT * Math.PI);
      const freeFlowX =
        Math.sin(localT * p.curlFreq * Math.PI + p.phase + time * 0.8) * p.curlAmp * flightEnv;
      const freeFlowY =
        Math.sin(localT * 4.5 + p.phase * 1.3 + time * 0.6) * 24 * flightEnv;

      const mergeT = smoothstep(0.86, 1.0, localT);
      let goalX = lerp(startX, endX, localT) + freeFlowX;
      let goalY = lerp(startY, endY, localT) + freeFlowY;

      let pointerSpark = 0;
      const dx = goalX - pointerX;
      const dy = goalY - pointerY;
      const dist = Math.hypot(dx, dy);
      if (dist < 100 && dist > 0.01) {
        pointerSpark = 1 - dist / 100;
        const push = pointerSpark * (mergeT > 0.7 ? 14 : 26);
        goalX += (dx / dist) * push;
        goalY += (dy / dist) * push;
      }

      if (!p.init) {
        p.curX = goalX;
        p.curY = goalY;
        p.init = true;
      } else {
        p.curX += (goalX - p.curX) * 0.24;
        p.curY += (goalY - p.curY) * 0.24;
      }

      const mergeAlpha = lerp(
        0.95,
        Math.min(0.9, 0.34 + 0.16 * Math.sin(time * 2.1 + p.phase) + pointerSpark * 0.55),
        mergeT
      );
      const radius = p.radius * lerp(1.15, 0.85 + pointerSpark * 0.35, mergeT);

      ctx.globalAlpha = masterAlpha * mergeAlpha;
      ctx.fillStyle = pointerSpark > 0.3 ? '#fff2b2' : '#fec504';
      ctx.beginPath();
      ctx.arc(p.curX, p.curY, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    rafId = requestAnimationFrame(renderFrame);
  }

  function ensureLoop() {
    if (!rafId && shouldRender()) {
      rafId = requestAnimationFrame(renderFrame);
    }
  }
}

function sampleShirtTargets(src, count) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = 120;
        const h = 160;
        const off = document.createElement('canvas');
        off.width = w;
        off.height = h;
        const octx = off.getContext('2d');
        if (!octx) return resolve(null);

        octx.drawImage(img, 0, 0, w, h);
        const data = octx.getImageData(0, 0, w, h).data;
        const candidates = [];

        const yStart = Math.floor(h * 0.51);
        const yEnd = Math.floor(h * 0.84);
        const xStart = Math.floor(w * 0.33);
        const xEnd = Math.floor(w * 0.68);

        for (let y = yStart; y < yEnd; y++) {
          for (let x = xStart; x < xEnd; x++) {
            const idx = (y * w + x) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;
            if (lum < 78 && Math.abs(r - b) < 22) {
              candidates.push({
                nx: (x + 0.5) / w,
                ny: (y + 0.5) / h,
              });
            }
          }
        }

        if (candidates.length < count) return resolve(null);

        const picked = [];
        const step = candidates.length / count;
        for (let i = 0; i < count; i++) {
          const index = Math.min(candidates.length - 1, Math.floor(i * step));
          picked.push(candidates[index]);
        }
        resolve(picked);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}
