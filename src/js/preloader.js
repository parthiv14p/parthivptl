import gsap from 'gsap';
import { sfx } from './sfx.js';

const PHASES = [
  { at: 0, text: '01 // INITIALIZING CANVAS' },
  { at: 38, text: '02 // CALIBRATING 120HZ MOTION' },
  { at: 78, text: '03 // ATELIER STUDIO READY' },
];

const RING_CIRCUMFERENCE = 119.38;

/**
 * Minimal & Interactive Studio Aperture Preloader:
 * - Deep matte Obsidian (#09090b) stage with architectural border frame
 * - Self-drawing orbital ring SVG + sequential system calibration badges
 * - Real-time cursor light-field spotlight & micro depth tilt (compositor-only)
 * - Acid Gold horizon light-blade sweep into dual-shutter aperture reveal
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
  const centerEl = root.querySelector('[data-preloader-center]');
  const glowEl = root.querySelector('[data-preloader-glow]');
  const bladeEl = root.querySelector('[data-preloader-blade]');
  const topShutter = root.querySelector('[data-preloader-top]');
  const bottomShutter = root.querySelector('[data-preloader-bottom]');
  const eyebrowEl = root.querySelector('[data-preloader-eyebrow]');
  const wordmarkEl = root.querySelector('[data-preloader-wordmark]');
  const ringEl = root.querySelector('[data-preloader-ring]');
  const orbitalSvg = root.querySelector('.ml-orbital-svg');
  const countEl = root.querySelector('[data-preloader-count]');
  const phaseEl = root.querySelector('[data-preloader-phase]');
  const railEl = root.querySelector('[data-preloader-rail]');
  const barEl = root.querySelector('[data-preloader-bar]');
  const dotEl = root.querySelector('[data-preloader-dot]');
  const skipBtn = root.querySelector('[data-preloader-skip]');
  const calChips = Array.from(root.querySelectorAll('[data-cal-step]'));

  let dismissed = false;
  let rafId = null;
  let lastProgress = 0;
  let assetsDone = false;
  let progressDone = false;
  let railWidth = railEl?.clientWidth || 320;
  const startTime = performance.now();
  const BASE_DURATION_MS = 1480;

  const measureRail = () => {
    railWidth = railEl?.clientWidth || 320;
  };
  window.addEventListener('resize', measureRail, { passive: true });

  // Interactive cursor ambient light field & gentle tilt on desktop/fine pointer
  const xCenterTilt = centerEl ? gsap.quickTo(centerEl, 'x', { duration: 0.35, ease: 'power3.out' }) : null;
  const yCenterTilt = centerEl ? gsap.quickTo(centerEl, 'y', { duration: 0.35, ease: 'power3.out' }) : null;
  const rotOrbit = orbitalSvg ? gsap.quickTo(orbitalSvg, 'rotation', { duration: 0.4, ease: 'power2.out' }) : null;

  const onPointerMove = (e) => {
    if (dismissed || prefersReduced) return;
    const vw = Math.max(1, window.innerWidth);
    const vh = Math.max(1, window.innerHeight);
    const nx = e.clientX / vw;
    const ny = e.clientY / vh;

    if (glowEl) {
      glowEl.style.setProperty('--ml-mx', `${(nx * 100).toFixed(1)}%`);
      glowEl.style.setProperty('--ml-my', `${(ny * 100).toFixed(1)}%`);
    }
    xCenterTilt?.((nx - 0.5) * 14);
    yCenterTilt?.((ny - 0.5) * 9);
    rotOrbit?.((nx - 0.5) * 65 + (ny - 0.5) * 35);
  };
  root.addEventListener('pointermove', onPointerMove, { passive: true });

  // Staggered masked baseline entrance for typography
  if (!prefersReduced) {
    gsap.from([eyebrowEl, wordmarkEl].filter(Boolean), {
      yPercent: 115,
      opacity: 0,
      duration: 0.72,
      stagger: 0.08,
      ease: 'expo.out',
      clearProps: 'transform',
    });
  }

  function renderProgress(rawPct) {
    const pct = Math.min(100, Math.max(0, rawPct));
    const rounded = Math.round(pct);
    const ratio = pct / 100;

    if (countEl) countEl.textContent = String(rounded).padStart(3, '0');
    if (barEl) barEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
    if (dotEl) dotEl.style.transform = `translate3d(${(ratio * railWidth).toFixed(1)}px, -50%, 0)`;
    if (ringEl) {
      ringEl.style.strokeDashoffset = (RING_CIRCUMFERENCE * (1 - ratio)).toFixed(2);
    }

    if (calChips.length >= 3) {
      calChips[0].classList.toggle('is-ready', rounded >= 18);
      calChips[1].classList.toggle('is-ready', rounded >= 52);
      calChips[2].classList.toggle('is-ready', rounded >= 84);
    }

    let activePhase = PHASES[0];
    for (const p of PHASES) {
      if (rounded >= p.at) activePhase = p;
    }
    if (phaseEl && phaseEl.textContent !== activePhase.text) {
      phaseEl.textContent = activePhase.text;
    }
  }

  const onKeyDown = (e) => {
    if (!dismissed && e.key === 'Escape') finishExit(true);
  };

  function cleanup() {
    window.removeEventListener('resize', measureRail);
    root.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('keydown', onKeyDown);
    root.remove();
  }

  function finishExit(immediate = false) {
    if (dismissed) return;
    dismissed = true;
    document.removeEventListener('keydown', onKeyDown);
    root.removeEventListener('pointermove', onPointerMove);
    if (rafId) cancelAnimationFrame(rafId);

    renderProgress(100);
    unlockScroll();

    if (prefersReduced) {
      root.style.pointerEvents = 'none';
      root.style.transition = 'opacity 0.25s ease';
      root.style.opacity = '0';
      onRevealStart?.();
      setTimeout(cleanup, immediate ? 140 : 280);
      return;
    }

    root.style.pointerEvents = 'none';
    const tl = gsap.timeline({ onComplete: cleanup });
    const fadeDur = immediate ? 0.14 : 0.24;
    const splitDur = immediate ? 0.36 : 0.56;

    tl.to(
      ['.ml-above-line', '.ml-below-line', '.ml-top-bar', '.ml-bottom-bar'],
      {
        y: -14,
        opacity: 0,
        duration: fadeDur,
        stagger: 0.02,
        ease: 'power2.in',
      },
      0
    )
      .to(
        railEl,
        {
          scaleX: 1.06,
          opacity: 0,
          duration: fadeDur + 0.05,
          ease: 'power2.inOut',
        },
        0.04
      )
      .fromTo(
        bladeEl,
        { scaleX: 0, opacity: 0.9 },
        { scaleX: 1, opacity: 1, duration: immediate ? 0.16 : 0.26, ease: 'expo.out' },
        immediate ? 0.06 : 0.1
      )
      .to(
        bladeEl,
        { opacity: 0, duration: immediate ? 0.16 : 0.24, ease: 'power2.out' },
        immediate ? 0.18 : 0.28
      )
      .set(root, { backgroundColor: 'transparent' }, 0.14)
      .set(stage, { opacity: 0 }, 0.22)
      .add(() => {
        onRevealStart?.();
      }, immediate ? 0.14 : 0.24)
      .to(
        topShutter,
        {
          yPercent: -102,
          duration: splitDur,
          ease: 'expo.inOut',
        },
        immediate ? 0.12 : 0.2
      )
      .to(
        bottomShutter,
        {
          yPercent: 102,
          duration: splitDur,
          ease: 'expo.inOut',
        },
        immediate ? 0.12 : 0.2
      );
  }

  function tryFinish() {
    if (progressDone && assetsDone) {
      finishExit(false);
    }
  }

  const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);

  function tick(now) {
    if (dismissed) return;
    const elapsedRatio = Math.min(1, (now - startTime) / BASE_DURATION_MS);
    const natural = easeOutQuart(elapsedRatio) * 100;
    lastProgress = Math.min(100, Math.max(lastProgress, natural));

    renderProgress(lastProgress);

    if (lastProgress >= 99.6) {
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
    new Promise((resolve) => setTimeout(resolve, 1100)),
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
  }, 2700);

  skipBtn?.addEventListener('click', () => {
    sfx.playTick(640);
    finishExit(true);
  });
  document.addEventListener('keydown', onKeyDown);

  renderProgress(0);
  rafId = requestAnimationFrame(tick);
}
