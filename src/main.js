import { initTextSplits } from './js/text-split.js';
import { initHeroBg } from './js/hero-bg.js';
import { initHeroColorLens } from './js/hero-color-lens.js';
import { initMotionSystem } from './js/motion.js';
import { initInteractions } from './js/interactions.js';
import { initSpatialCapabilitiesCanvas } from './js/spatial-canvas.js';

document.addEventListener('DOMContentLoaded', () => {
  initTextSplits();
  initHeroBg();
  initHeroColorLens();
  initMotionSystem();
  initInteractions();
  initSpatialCapabilitiesCanvas();
});
