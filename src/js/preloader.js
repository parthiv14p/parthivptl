import gsap from 'gsap';

const PRELOADER_BEATS = [
  { at: 0, text: 'CONVINCING PYTHON & REACT TO GET ALONG...', chai: 'CHAI: BREWING' },
  { at: 24, text: 'CLOSING 14 STACKOVERFLOW TABS QUIETLY...', chai: 'CHAI: SIPPING' },
  { at: 50, text: 'REMOVING SPARKLES SO THE SITE STAYS COOL...', chai: 'CHAI: LOW' },
  { at: 76, text: 'REHEARSING "IT WORKS ON VERCEL TOO"...', chai: 'CHAI: CRITICAL' },
  { at: 96, text: '100% CAFFEINE COMPLIANT. OPENING STUDIO.', chai: 'CHAI: REFILLED ✓' },
];

/**
 * Full-Viewport 1-of-1 Builder Diagnostic & Molten Gold Liquid Preloader:
 * - Zero centered card or bounding box; pure full-bleed viewport edge choreography.
 * - Left-to-right Ivory & Signal Gold typography flood synced with witty dev-reality telemetry
 *   and CHAI level gauge, then obsidian-and-gold double curtain sweep into Hero.
 */
export function runCrazyPreloader(onRevealStart) {
  const root = document.querySelector('[data-preloader]');
  if (!root) {
    onRevealStart?.();
    return;
  }

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const darkCurtain = root.querySelector('[data-preloader-dark]');
  const goldCurtain = root.querySelector('[data-preloader-gold]');
  const fillType = root.querySelector('[data-preloader-fill]');
  const countEl = root.querySelector('[data-preloader-count]');
  const chaiEl = root.querySelector('[data-preloader-chai]');
  const barEl = root.querySelector('[data-preloader-bar]');
  const statusEl = root.querySelector('[data-preloader-status]');
  const skipBtn = root.querySelector('[data-preloader-skip]');

  let dismissed = false;
  const state = { pct: 0 };

  if (prefersReduced) {
    const fill = root.querySelector('[data-preloader-fill]');
    const bar = root.querySelector('[data-preloader-bar]');
    const count = root.querySelector('[data-preloader-count]');
    const chai = root.querySelector('[data-preloader-chai]');
    const status = root.querySelector('[data-preloader-status]');
    const skip = root.querySelector('[data-preloader-skip]');

    if (fill) fill.style.setProperty('--load-pct', '100%');
    if (bar) bar.style.transform = 'scaleX(1)';
    if (count) count.textContent = '100%';
    if (chai) chai.textContent = 'CHAI: BREWED';
    if (status) status.textContent = '14 STACKOVERFLOW TABS CLOSED. CHAI POURED.';

    let done = false;
    const dismissReduced = () => {
      if (done) return;
      done = true;
      root.setAttribute('aria-hidden', 'true');
      root.style.pointerEvents = 'none';
      root.style.opacity = '0';
      onRevealStart?.();
      setTimeout(() => root.remove(), 220);
    };

    skip?.addEventListener('click', dismissReduced, { once: true });
    document.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape') dismissReduced();
      },
      { once: true }
    );
    setTimeout(dismissReduced, 1250);
    return;
  }

  gsap.from('.preloader-liquid-type', {
    y: 18,
    duration: 0.48,
    ease: 'power3.out',
    clearProps: 'transform',
  });

  function renderProgress(v) {
    const clamped = Math.min(100, Math.max(0, Math.round(v)));
    if (countEl) countEl.textContent = `${String(clamped).padStart(3, '0')}%`;
    if (fillType) fillType.style.setProperty('--load-pct', `${clamped}%`);
    if (barEl) barEl.style.transform = `scaleX(${(clamped / 100).toFixed(3)})`;

    let activeBeat = PRELOADER_BEATS[0];
    for (const beat of PRELOADER_BEATS) {
      if (clamped >= beat.at) activeBeat = beat;
    }
    if (statusEl && statusEl.textContent !== activeBeat.text) {
      statusEl.textContent = activeBeat.text;
    }
    if (chaiEl && chaiEl.textContent !== activeBeat.chai) {
      chaiEl.textContent = activeBeat.chai;
      chaiEl.dataset.chaiTone = clamped >= 76 && clamped < 96 ? 'critical' : clamped >= 96 ? 'ready' : 'normal';
    }
  }

  function dismiss(immediate = false) {
    if (dismissed) return;
    dismissed = true;

    if (immediate) {
      renderProgress(100);
      onRevealStart?.();
      gsap.to(darkCurtain, { yPercent: -102, duration: 0.42, ease: 'expo.inOut' });
      gsap.to(goldCurtain, {
        yPercent: -102,
        duration: 0.5,
        delay: 0.05,
        ease: 'expo.inOut',
        onComplete: () => root.remove(),
      });
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => root.remove(),
    });

    tl.to('.preloader-liquid-type', {
      scale: 1.03,
      opacity: 0,
      duration: 0.24,
      ease: 'power2.in',
    })
      .to(
        ['.preloader-corner-top', '.preloader-corner-bottom'],
        {
          opacity: 0,
          duration: 0.18,
        },
        0
      )
      .to(
        darkCurtain,
        {
          yPercent: -102,
          duration: 0.58,
          ease: 'expo.inOut',
        },
        0.12
      )
      .add(() => {
        onRevealStart?.();
      }, 0.25)
      .to(
        goldCurtain,
        {
          yPercent: -102,
          duration: 0.62,
          ease: 'expo.inOut',
        },
        0.19
      );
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

  const assetsReady = Promise.race([
    Promise.all([document.fonts?.ready || Promise.resolve(), heroReady]),
    new Promise((resolve) => setTimeout(resolve, 1450)),
  ]);

  let tweenDone = false;
  let assetsDone = false;
  const checkComplete = () => {
    if (tweenDone && assetsDone) dismiss(false);
  };

  gsap.to(state, {
    pct: 100,
    duration: 1.35,
    ease: 'power2.inOut',
    onUpdate: () => renderProgress(state.pct),
    onComplete: () => {
      tweenDone = true;
      checkComplete();
    },
  });

  assetsReady.then(() => {
    assetsDone = true;
    checkComplete();
  });

  skipBtn?.addEventListener('click', () => dismiss(true));
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') dismiss(true);
  });
}
