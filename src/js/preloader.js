import gsap from 'gsap';
import { sfx } from './sfx.js';

const QUIPS = [
  { at: 0, text: 'WARMING THREE.JS SHADERS & BREWING CHAI...', chai: 'CHAI ENGINE: BREWING' },
  { at: 26, text: 'CLOSING 14 STACKOVERFLOW TABS QUIETLY...', chai: 'CHAI ENGINE: WARM' },
  { at: 55, text: 'REMOVING BORING RESUME TEMPLATES...', chai: 'CHAI ENGINE: STEADY' },
  { at: 84, text: 'CONCEPT -> REALITY // READY TO LAUNCH.', chai: 'CHAI ENGINE: FULL TANK ✓' },
];

const RING_CIRCUMFERENCE = 553;

/**
 * Full-Viewport 1-of-1 Orbital Monolith Studio Preloader:
 * - Features a precision orbital SVG ring gauge orbiting centered PARTHIV Patel typography,
 *   witty one-liner studio quips, interactive "WARP x2" boost, and a 2-leaf horizontal split curtain.
 */
export function runCrazyPreloader(onRevealStart) {
  const root = document.querySelector('[data-preloader]');
  const unlockScroll = () => document.documentElement.classList.remove('is-preloading');

  if (!root) {
    unlockScroll();
    onRevealStart?.();
    return;
  }

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = root.querySelector('[data-preloader-stage]');
  const goldWash = root.querySelector('[data-preloader-gold]');
  const topDoor = root.querySelector('[data-preloader-top]');
  const bottomDoor = root.querySelector('[data-preloader-bottom]');
  const ringEl = root.querySelector('[data-preloader-ring]');
  const countEl = root.querySelector('[data-preloader-count]');
  const quipEl = root.querySelector('[data-preloader-quip]');
  const chaiEl = root.querySelector('[data-preloader-chai]');
  const barEl = root.querySelector('[data-preloader-bar]');
  const boostBtn = root.querySelector('[data-preloader-boost]');
  const skipBtn = root.querySelector('[data-preloader-skip]');

  let dismissed = false;
  let rafId = null;
  let lastProgress = 0;
  let boostOffset = 0;
  let boostCount = 0;
  let assetsDone = false;
  let progressDone = false;
  const startTime = performance.now();
  const BASE_DURATION_MS = 2050;

  function renderProgress(rawPct) {
    const pct = Math.min(100, Math.max(0, rawPct));
    const rounded = Math.round(pct);

    if (countEl) countEl.textContent = `${String(rounded).padStart(2, '0')}%`;
    if (barEl) barEl.style.transform = `scaleX(${(pct / 100).toFixed(3)})`;
    if (ringEl) {
      ringEl.style.strokeDashoffset = (RING_CIRCUMFERENCE * (1 - pct / 100)).toFixed(1);
    }

    let activeQuip = QUIPS[0];
    for (const q of QUIPS) {
      if (rounded >= q.at) activeQuip = q;
    }
    if (quipEl && quipEl.textContent !== activeQuip.text) {
      quipEl.textContent = activeQuip.text;
    }
    if (chaiEl && boostCount === 0 && chaiEl.textContent !== activeQuip.chai) {
      chaiEl.textContent = activeQuip.chai;
      chaiEl.dataset.chaiTone = rounded >= 84 ? 'ready' : 'normal';
    }
  }

  const onKeyDown = (e) => {
    if (!dismissed && e.key === 'Escape') finishExit(true);
  };

  function finishExit(immediate = false) {
    if (dismissed) return;
    dismissed = true;
    document.removeEventListener('keydown', onKeyDown);
    if (rafId) cancelAnimationFrame(rafId);

    renderProgress(100);
    unlockScroll();

    if (prefersReduced) {
      root.style.pointerEvents = 'none';
      root.style.transition = 'opacity 0.28s ease';
      root.style.opacity = '0';
      onRevealStart?.();
      setTimeout(() => root.remove(), immediate ? 160 : 300);
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => root.remove(),
    });

    if (immediate) {
      if (goldWash) goldWash.style.opacity = '1';
      if (stage) stage.style.background = 'transparent';
      onRevealStart?.();
      tl.to(stage, { opacity: 0, scale: 0.96, duration: 0.16, ease: 'power2.in' }, 0)
        .to(topDoor, { yPercent: -102, duration: 0.44, ease: 'expo.inOut' }, 0.04)
        .to(bottomDoor, { yPercent: 102, duration: 0.44, ease: 'expo.inOut' }, 0.04)
        .to(goldWash, { opacity: 0, duration: 0.22 }, 0.22);
      return;
    }

    tl.set(goldWash, { opacity: 1 })
      .set(stage, { background: 'transparent' })
      .to('.preloader-orbit-frame', { scale: 1.12, opacity: 0, duration: 0.24, ease: 'power2.in' }, 0)
      .to(['.preloader-top-rail', '.preloader-bottom-rail', '.preloader-quip'], { opacity: 0, duration: 0.18 }, 0)
      .to(topDoor, { yPercent: -102, duration: 0.62, ease: 'expo.inOut' }, 0.12)
      .to(bottomDoor, { yPercent: 102, duration: 0.62, ease: 'expo.inOut' }, 0.12)
      .add(() => {
        onRevealStart?.();
      }, 0.24)
      .to(goldWash, { opacity: 0, duration: 0.34, ease: 'power2.out' }, 0.36);
  }

  function tryFinish() {
    if (progressDone && assetsDone) {
      finishExit(false);
    }
  }

  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function tick(now) {
    if (dismissed) return;
    const elapsedRatio = Math.min(1, (now - startTime) / BASE_DURATION_MS);
    const natural = easeInOutCubic(elapsedRatio) * 100;
    const combined = Math.min(100, Math.max(lastProgress, natural + boostOffset));
    lastProgress = combined;

    renderProgress(combined);

    if (combined >= 99.6) {
      renderProgress(100);
      progressDone = true;
      tryFinish();
      return;
    }

    rafId = requestAnimationFrame(tick);
  }

  const heroImg = document.querySelector('.hero-portrait-img');
  const heroReady = heroImg
    ? heroImg.complete
      ? Promise.resolve()
      : new Promise((resolve) => {
          heroImg.addEventListener('load', resolve, { once: true });
          heroImg.addEventListener('error', resolve, { once: true });
        })
    : Promise.resolve();

  Promise.race([
    Promise.all([document.fonts?.ready || Promise.resolve(), heroReady]),
    new Promise((resolve) => setTimeout(resolve, 1350)),
  ]).then(() => {
    assetsDone = true;
    tryFinish();
  });

  setTimeout(() => {
    if (!dismissed) {
      assetsDone = true;
      progressDone = true;
      finishExit(false);
    }
  }, 3600);

  boostBtn?.addEventListener('click', () => {
    if (dismissed) return;
    boostCount += 1;
    boostOffset += 25;
    sfx.playTick(580 + boostCount * 105);
    if (chaiEl) {
      chaiEl.textContent = `WARP DRIVE ×${boostCount + 1} ⚡`;
      chaiEl.dataset.chaiTone = 'ready';
    }
    const next = Math.min(100, lastProgress + 25);
    lastProgress = next;
    renderProgress(next);
    if (next >= 100) {
      assetsDone = true;
      progressDone = true;
      sfx.playChord();
      finishExit(true);
    }
  });

  skipBtn?.addEventListener('click', () => finishExit(true));
  document.addEventListener('keydown', onKeyDown);

  renderProgress(0);
  rafId = requestAnimationFrame(tick);
}
