/**
 * LIGHT MODE for slow phones. Everything stays, only the canvases draw fewer pixels.
 * It starts at once on phones with little memory or with data saver on, and later by itself
 * when the hero cannot keep up. To see it anywhere: /?lite=1
 */
const asked = new URLSearchParams(window.location.search).has('lite');
export const quality = { lite: asked || (navigator.deviceMemory || 8) <= 3 || Boolean(navigator.connection?.saveData) };

/** The screen's pixel ratio, but never more than max, and much less in light mode. */
export const dpr = (max = 2) => Math.min(window.devicePixelRatio || 1, quality.lite ? Math.min(max, 1.25) : max);

/** Looks at real frames for a while; fn runs once if they are too slow. */
export function watchSpeed(fn) {
  const times = [];
  return (delta) => {
    if (quality.lite || times.length > 150 || delta > 250) return;
    times.push(delta);
    if (times.length % 50) return;
    const middle = times.slice(-50).sort((a, b) => a - b)[25];
    if (middle < 26) return;
    quality.lite = true;
    document.documentElement.classList.add('is-lite');
    fn();
  };
}
if (quality.lite) document.documentElement.classList.add('is-lite');

/**
 * PHONES AND TABLETS. They have a fast screen but little room for work: the page scrolls by itself there,
 * canvases are smaller, and nothing is drawn again while it looks the same.
 */
export const touch = window.matchMedia('(pointer: coarse)').matches;
export const phone = touch || window.innerWidth < 832;
document.documentElement.classList.toggle('is-phone', phone);

/**
 * How closely a picture follows the scroll (ScrollTrigger's scrub). Lenis already makes the scroll of a mouse soft, so
 * there it follows exactly. A finger moves in small jumps; there the picture takes a moment to catch up and glides.
 */
export const follow = touch ? 0.3 : true;

/** On a phone fn runs in every second frame, with the time of both. */
export function calm(fn) {
  if (!phone) return fn;
  let odd = false;
  let kept = 0;
  return (time, delta) => {
    odd = !odd;
    kept += delta;
    if (odd) return;
    fn(time, kept);
    kept = 0;
  };
}

/** Calls fn once, when the visitor has not scrolled for a moment. So heavy things never load in the middle of a swipe. */
export function whenQuiet(fn, wait = 500) {
  let timer = 0;
  const later = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      window.removeEventListener('scroll', later);
      fn();
    }, wait);
  };
  window.addEventListener('scroll', later, { passive: true });
  later();
}

/** Heavy parts of the page (3D). On a phone they are built one after the other in quiet moments, before anyone gets there. */
const queue = [];
let busy = true; // until the hero has arrived
const nextOne = () => {
  const job = queue.shift();
  busy = Boolean(job);
  if (job) whenQuiet(() => Promise.resolve(job()).finally(nextOne), 450);
};
window.addEventListener('parthiv:arrived', () => setTimeout(nextOne, 1500), { once: true });
export function prepare(job) {
  if (!phone) return;
  queue.push(job);
  if (!busy) nextOne();
}

/** A short break in long work, so the page can move in between. */
export const breathe = () => new Promise((done) => { setTimeout(done, 0); });
