import gsap from 'gsap';

const PRELOADER_BEATS = [
  { at: 0, text: 'INITIALIZING STUDIO' },
  { at: 35, text: 'CALIBRATING INTERFACES' },
  { at: 75, text: 'READY TO BUILD' },
];

/**
 * Full-Viewport Kinetic Gold Liquid Fill & Dual-Curtain Wipe Preloader:
 * - Zero centered card or bounding box; pure full-bleed viewport edge choreography.
 * - Left-to-right molten Signal Gold & Ivory clip reveal synced with 000% -> 100%,
 *   followed by an obsidian-then-gold curtain sweep unveiling the live Hero.
 */
export function runCrazyPreloader(onRevealStart) {
  const root = document.querySelector('[data-preloader]');
  if (!root) {
    onRevealStart?.();
    return;
  }

  const darkCurtain = root.querySelector('[data-preloader-dark]');
  const goldCurtain = root.querySelector('[data-preloader-gold]');
  const fillType = root.querySelector('[data-preloader-fill]');
  const countEl = root.querySelector('[data-preloader-count]');
  const barEl = root.querySelector('[data-preloader-bar]');
  const statusEl = root.querySelector('[data-preloader-status]');
  const skipBtn = root.querySelector('[data-preloader-skip]');

  let dismissed = false;
  const state = { pct: 0 };

  gsap.from('.preloader-liquid-type', {
    y: 28,
    opacity: 0,
    duration: 0.55,
    ease: 'power3.out',
    clearProps: 'transform,opacity',
  });

  function renderProgress(v) {
    const clamped = Math.min(100, Math.max(0, Math.round(v)));
    if (countEl) countEl.textContent = `${String(clamped).padStart(3, '0')}%`;
    if (fillType) fillType.style.setProperty('--load-pct', `${clamped}%`);
    if (barEl) barEl.style.transform = `scaleX(${(clamped / 100).toFixed(3)})`;
    if (statusEl) {
      let msg = PRELOADER_BEATS[0].text;
      for (const beat of PRELOADER_BEATS) {
        if (clamped >= beat.at) msg = beat.text;
      }
      if (statusEl.textContent !== msg) statusEl.textContent = msg;
    }
  }

  function dismiss(immediate = false) {
    if (dismissed) return;
    dismissed = true;

    if (immediate) {
      renderProgress(100);
      onRevealStart?.();
      gsap.to(darkCurtain, { yPercent: -102, duration: 0.45, ease: 'expo.inOut' });
      gsap.to(goldCurtain, {
        yPercent: -102,
        duration: 0.54,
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
          duration: 0.2,
        },
        0
      )
      .to(
        darkCurtain,
        {
          yPercent: -102,
          duration: 0.6,
          ease: 'expo.inOut',
        },
        0.12
      )
      .add(() => {
        onRevealStart?.();
      }, 0.26)
      .to(
        goldCurtain,
        {
          yPercent: -102,
          duration: 0.64,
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
    new Promise((resolve) => setTimeout(resolve, 1100)),
  ]);

  let tweenDone = false;
  let assetsDone = false;
  const checkComplete = () => {
    if (tweenDone && assetsDone) dismiss(false);
  };

  gsap.to(state, {
    pct: 100,
    duration: 1.0,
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
