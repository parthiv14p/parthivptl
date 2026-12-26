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
