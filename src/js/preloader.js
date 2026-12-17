import gsap from 'gsap';

const PRELOADER_BEATS = [
  { at: 0, text: 'INITIALIZING STUDIO' },
  { at: 32, text: 'LOADING ARCHITECTURE' },
  { at: 72, text: 'READY TO BUILD' },
];

/**
 * Split-Horizon Orbital Monogram & Dual-Blade Curtain Preloader:
 * - Zero background canvas loops so Frame 1 opens instantaneously at 120fps.
 * - Masked PARTHIV Patel kinetic lockup rises in sync with the Signal Gold orbital crest,
 *   then triggers a razor-sharp horizon laser split tearing top & bottom blades apart.
 */
export function runCrazyPreloader(onRevealStart) {
  const root = document.querySelector('[data-preloader]');
  if (!root) {
    onRevealStart?.();
    return;
  }

  const topBlade = root.querySelector('.preloader-blade-top');
  const bottomBlade = root.querySelector('.preloader-blade-bottom');
  const horizonLine = root.querySelector('[data-preloader-horizon]');
  const firstEl = root.querySelector('[data-preloader-first]');
  const lastEl = root.querySelector('[data-preloader-last]');
  const sweepEl = root.querySelector('[data-preloader-sweep]');
  const countEl = root.querySelector('[data-preloader-count]');
  const barEl = root.querySelector('[data-preloader-bar]');
  const statusEl = root.querySelector('[data-preloader-status]');
  const skipBtn = root.querySelector('[data-preloader-skip]');

  let dismissed = false;
  const state = { pct: 0 };

  if (firstEl && lastEl) {
    gsap.fromTo(
      [firstEl, lastEl],
      { yPercent: 112 },
      { yPercent: 0, duration: 0.65, stagger: 0.08, ease: 'power3.out' }
    );
  }
  if (sweepEl) {
    gsap.fromTo(
      sweepEl,
      { xPercent: -120 },
      { xPercent: 220, duration: 1.0, ease: 'power2.inOut' }
    );
  }

  function renderProgress(v) {
    const clamped = Math.min(100, Math.max(0, Math.round(v)));
    if (countEl) countEl.textContent = `${String(clamped).padStart(3, '0')}%`;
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
      gsap.to(topBlade, { yPercent: -102, duration: 0.48, ease: 'expo.inOut' });
      gsap.to(bottomBlade, {
        yPercent: 102,
        duration: 0.48,
        ease: 'expo.inOut',
        onComplete: () => root.remove(),
      });
      gsap.to('.preloader-stage', { opacity: 0, duration: 0.22 });
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => root.remove(),
    });

    tl.to('.preloader-stage', {
      scale: 0.94,
      opacity: 0,
      duration: 0.24,
      ease: 'power2.in',
    })
      .to(
        horizonLine,
        {
          scaleX: 1,
          opacity: 1,
          duration: 0.24,
          ease: 'power3.out',
        },
        0.04
      )
      .add(() => {
        onRevealStart?.();
      }, 0.2)
      .to(
        horizonLine,
        {
          opacity: 0,
          duration: 0.22,
        },
        0.26
      )
      .to(
        topBlade,
        {
          yPercent: -102,
          duration: 0.62,
          ease: 'expo.inOut',
        },
        0.22
      )
      .to(
        bottomBlade,
        {
          yPercent: 102,
          duration: 0.62,
          ease: 'expo.inOut',
        },
        0.22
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
    new Promise((resolve) => setTimeout(resolve, 1150)),
  ]);

  let tweenDone = false;
  let assetsDone = false;
  const checkComplete = () => {
    if (tweenDone && assetsDone) dismiss(false);
  };

  gsap.to(state, {
    pct: 100,
    duration: 1.05,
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
