import gsap from 'gsap';
import { sfx } from './sfx.js';

const QUIPS = [
  { at: 0, text: 'WARMING THREE.JS SHADERS & BREWING CHAI...', chai: 'CHAI ENGINE: BREWING' },
  { at: 26, text: 'CLOSING 14 STACKOVERFLOW TABS QUIETLY...', chai: 'CHAI ENGINE: STEEPING' },
  { at: 54, text: 'REMOVING BORING RESUME TEMPLATES...', chai: 'CHAI ENGINE: STEADY' },
  { at: 82, text: 'CONCEPT -> REALITY // READY TO LAUNCH.', chai: 'CHAI ENGINE: FULL TANK ✓' },
];

/**
 * Full-Viewport Pop-Art Bold Stripes & Chai Boost Preloader (#05):
 * - Bold slanted Acid Gold / Obsidian / Cream Ivory geometric stripes
 * - Split-contrast "PARTHIV" display lockup + "loading reality..." serif script
 * - Custom vector Masala Chai cup + interactive "TAP CHAI +25%" boost
 * - 000%–100% tabular counter + ruled bottom gauge + multi-ribbon diagonal exit wipe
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
  const exitCurtain = root.querySelector('[data-preloader-exit]');
  const bands = Array.from(root.querySelectorAll('.pp-band'));
  const countEl = root.querySelector('[data-preloader-count]');
  const quipEl = root.querySelector('[data-preloader-quip]');
  const chaiEl = root.querySelector('[data-preloader-chai]');
  const tabsEl = root.querySelector('[data-pp-tabs]');
  const barEl = root.querySelector('[data-preloader-bar]');
  const cupEl = root.querySelector('[data-preloader-cup]');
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
  const BASE_DURATION_MS = 1850;

  function renderProgress(rawPct) {
    const pct = Math.min(100, Math.max(0, rawPct));
    const rounded = Math.round(pct);

    if (countEl) countEl.textContent = `${String(rounded).padStart(3, '0')}%`;
    if (barEl) barEl.style.transform = `scaleX(${(pct / 100).toFixed(3)})`;

    if (tabsEl && boostCount === 0) {
      const tabs = Math.max(2, Math.min(14, Math.round(4 + (pct / 100) * 10)));
      tabsEl.textContent = String(tabs).padStart(2, '0');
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
      chaiEl.dataset.chaiTone = rounded >= 82 ? 'ready' : 'normal';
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

    const leadOut = immediate ? 0.14 : 0.24;
    const bandDur = immediate ? 0.36 : 0.56;

    if (exitCurtain) exitCurtain.style.opacity = '1';

    tl.to(
      ['.pp-top-rail', '.pp-title-col', '.pp-collage-col', '.pp-ruler-dock'],
      {
        opacity: 0,
        y: -14,
        duration: leadOut,
        stagger: 0.025,
        ease: 'power2.in',
      },
      0
    );

    if (bands.length) {
      bands.forEach((band, i) => {
        const dir = i % 2 === 0 ? 1 : -1;
        tl.to(
          band,
          {
            xPercent: dir * 120,
            yPercent: -dir * 45,
            duration: bandDur,
            ease: 'expo.inOut',
          },
          0.08 + i * 0.032
        );
      });
    }

    tl.set(stage, { background: 'transparent' }, 0.16)
      .add(() => {
        onRevealStart?.();
      }, immediate ? 0.18 : 0.28)
      .to(
        exitCurtain,
        {
          opacity: 0,
          duration: immediate ? 0.22 : 0.34,
          ease: 'power2.out',
        },
        immediate ? 0.24 : 0.38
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
  }, 3800);

  boostBtn?.addEventListener('click', () => {
    if (dismissed) return;
    boostCount += 1;
    boostOffset += 25;
    sfx.playTick(560 + boostCount * 115);

    if (chaiEl) {
      chaiEl.textContent = `CHAI BOOST ×${boostCount + 1} ⚡`;
      chaiEl.dataset.chaiTone = 'ready';
    }
    if (tabsEl) {
      tabsEl.textContent = String(14 + boostCount * 3);
    }

    if (cupEl && !prefersReduced) {
      cupEl.classList.add('is-boosted');
      gsap.fromTo(
        cupEl,
        { scale: 0.88, rotate: -7 },
        {
          scale: 1,
          rotate: 0,
          duration: 0.45,
          ease: 'elastic.out(1, 0.45)',
          onComplete: () => cupEl.classList.remove('is-boosted'),
        }
      );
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
