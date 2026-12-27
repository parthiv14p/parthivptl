import gsap from 'gsap';
import { SCENES } from './js/cases.js';
import { touch } from './js/quality.js';
import { createMouseScroll } from './js/wheel.js';
import { initVisits } from './js/visits.js';

/** THE PAGE OF ONE PROJECT: its scene plays once. Everything else is plain HTML and CSS. */
let still = false; // like on the first page, only the switch in the footer there turns motion off
try {
  still = localStorage.getItem('parthiv-motion') === 'still';
} catch { /* no storage: motion stays on */ }
document.documentElement.classList.toggle('is-still', still);

// A mouse gets the same soft scroll as on the first page; a phone scrolls by itself
if (!still && !touch) {
  const scroll = createMouseScroll(false);
  document.documentElement.style.scrollBehavior = 'auto';
  gsap.ticker.add((time) => scroll.raf(time * 1000));
}

const main = document.querySelector('[data-work]');
const scene = main.querySelector('.case-scene');
if (!still) {
  scene.classList.add('is-moving');
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.out' }, onComplete: () => scene.classList.remove('is-moving') });
  SCENES[main.dataset.work]?.(tl, (sel) => Array.from(scene.querySelectorAll(sel)));
  // Written for the scroll, on a scale from 0 to 1. Here one unit takes two and a half seconds
  tl.timeScale(0.4);
  (document.fonts?.ready ?? Promise.resolve()).then(() => tl.play());
}
initVisits();
