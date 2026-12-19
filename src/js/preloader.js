import gsap from 'gsap';
import { sfx } from './sfx.js';

const PRELOADER_BEATS = [
  { at: 0, text: 'COMPILING REACT + THREE.JS + PYTHON SYSTEMS...', chai: 'CHAI TANK: BREWING' },
  { at: 22, text: 'NEGOTIATING PEACE BETWEEN PYTHON BACKEND & UI...', chai: 'CHAI TANK: SIPPING' },
  { at: 46, text: 'CLOSING 14 STACKOVERFLOW TABS QUIETLY...', chai: 'CHAI TANK: 54%' },
  { at: 70, text: 'DELETE FAKE SPARKLES -> KEEP PURE CRAFT...', chai: 'CHAI TANK: LOW' },
  { at: 92, text: '100% CAFFEINE COMPLIANT // STUDIO READY.', chai: 'CHAI TANK: REFILLED ✓' },
];

/**
 * Full-Viewport 1-of-1 PARTHIV.OS Reality Compiler Preloader:
 * - Zero boxy containers; runs smoothly on every machine (including reduced-motion OS settings)
 *   via an interactive requestAnimationFrame progress clock + 5-row live boot log.
 * - Includes an interactive "SIP CHAI (+20%)" turbo button and exits with a 5-blade
 *   alternating obsidian shutter split into the gold studio flash and Hero reveal.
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
  const goldFlash = root.querySelector('[data-preloader-gold]');
  const shutters = Array.from(root.querySelectorAll('[data-preloader-shutter]'));
  const fillType = root.querySelector('[data-preloader-fill]');
  const countEl = root.querySelector('[data-preloader-count]');
  const chaiEl = root.querySelector('[data-preloader-chai]');
  const barEl = root.querySelector('[data-preloader-bar]');
  const statusEl = root.querySelector('[data-preloader-status]');
  const boostBtn = root.querySelector('[data-preloader-boost]');
  const skipBtn = root.querySelector('[data-preloader-skip]');
  const bootRows = Array.from(root.querySelectorAll('[data-boot-at]'));

  let dismissed = false;
  let rafId = null;
  let targetBoost = 0;
  let lastProgress = 0;
  let boostCount = 0;
  let assetsDone = false;
  let progressDone = false;
  const startTime = performance.now();
  const BASE_DURATION_MS = 2350;

  function renderProgress(rawPct) {
    const pct = Math.min(100, Math.max(0, rawPct));
    const rounded = Math.round(pct);

    if (countEl) countEl.textContent = `${String(rounded).padStart(3, '0')}%`;
    if (fillType) fillType.style.setProperty('--load-pct', `${pct.toFixed(1)}%`);
    if (barEl) barEl.style.transform = `scaleX(${(pct / 100).toFixed(3)})`;

    let activeBeat = PRELOADER_BEATS[0];
    for (const beat of PRELOADER_BEATS) {
      if (rounded >= beat.at) activeBeat = beat;
    }
    if (statusEl && statusEl.textContent !== activeBeat.text) {
      statusEl.textContent = activeBeat.text;
    }
    if (chaiEl && boostCount === 0 && chaiEl.textContent !== activeBeat.chai) {
      chaiEl.textContent = activeBeat.chai;
      chaiEl.dataset.chaiTone = rounded >= 70 && rounded < 92 ? 'critical' : rounded >= 92 ? 'ready' : 'normal';
    }

    bootRows.forEach((row, i) => {
      const at = Number(row.dataset.bootAt || 0);
      const nextAt = i < bootRows.length - 1 ? Number(bootRows[i + 1].dataset.bootAt || 100) : 99;
      const badge = row.querySelector('[data-boot-badge]');
      const isDone = rounded >= nextAt || rounded === 100;
      const isActive = !isDone && rounded >= at;

      row.classList.toggle('is-done', isDone);
      row.classList.toggle('is-active', isActive);

      if (badge) {
        const nextLabel = isDone ? 'OK ✓' : isActive ? 'RUN' : 'WAIT';
        if (badge.textContent !== nextLabel) badge.textContent = nextLabel;
      }
    });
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
      if (goldFlash) goldFlash.style.opacity = '1';
      if (stage) stage.style.background = 'transparent';
      onRevealStart?.();
      tl.to(stage, { opacity: 0, duration: 0.16, ease: 'power2.in' }, 0)
        .to(
          shutters,
          {
            yPercent: (i) => (i % 2 === 0 ? -102 : 102),
            duration: 0.42,
            stagger: 0.03,
            ease: 'expo.inOut',
          },
          0.04
        )
        .to(goldFlash, { opacity: 0, duration: 0.22 }, 0.22);
      return;
    }

    tl.set(goldFlash, { opacity: 1 })
      .set(stage, { background: 'transparent' })
      .to(stage, {
      opacity: 0,
      y: -14,
      duration: 0.24,
      ease: 'power2.in',
    })
      .to(
        shutters,
        {
          yPercent: (i) => (i % 2 === 0 ? -102 : 102),
          duration: 0.62,
          stagger: 0.048,
          ease: 'expo.inOut',
        },
        0.12
      )
      .add(() => {
        onRevealStart?.();
      }, 0.28)
      .to(
        goldFlash,
        {
          yPercent: -102,
          duration: 0.46,
          ease: 'expo.inOut',
        },
        0.34
      );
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
    const combined = Math.min(100, Math.max(lastProgress, natural + targetBoost));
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

  // Wait for Hero portrait and web fonts (capped cleanly so it never stalls)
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
    new Promise((resolve) => setTimeout(resolve, 1400)),
  ]).then(() => {
    assetsDone = true;
    tryFinish();
  });

  // Safety failsafe: never strand visitor past 3.8s max even if browser suspends rAF
  setTimeout(() => {
    if (!dismissed) {
      assetsDone = true;
      progressDone = true;
      finishExit(false);
    }
  }, 3800);

  boostBtn?.addEventListener('click', () => {
    if (dismissed) return;
    boostCount += 1;
    targetBoost += 22;
    sfx.playTick(560 + boostCount * 90);
    if (chaiEl) {
      chaiEl.textContent = `TURBO SIP x${boostCount} ⚡`;
      chaiEl.dataset.chaiTone = 'ready';
    }
    const next = Math.min(100, lastProgress + 22);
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
