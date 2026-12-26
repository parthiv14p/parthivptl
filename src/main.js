import { openPaper } from './js/preloader.js';
import { initTextSplits } from './js/text-split.js';
import { initHero } from './js/hero.js';
import { initMotionSystem } from './js/motion.js';
import { initInteractions } from './js/interactions.js';
import { initSpatialCapabilitiesCanvas } from './js/spatial-canvas.js';
import { initVisits } from './js/visits.js';

document.addEventListener('DOMContentLoaded', () => {
  initVisits();
  // The visitor can draw at once; the page gets ready behind the paper, one part after the other
  const rest = [initTextSplits, initHero, initMotionSystem, initInteractions, initSpatialCapabilitiesCanvas];
  if (openPaper() !== 'new') {
    // On a reload the page must have its full height at once, so the browser can go back to its place
    rest.forEach((init) => init());
    return;
  }
  const next = () => {
    rest.shift()();
    if (rest.length) setTimeout(next, 30);
  };
  requestAnimationFrame(() => setTimeout(next, 60));
});
