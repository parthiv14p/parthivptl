import { initTextSplits } from './js/text-split.js';
import { initHeroBg } from './js/hero-bg.js';
import { initMotionSystem } from './js/motion.js';
import { initInteractions } from './js/interactions.js';
import { initScrollParticles } from './js/particles-scroll.js';
import { initSpatialCapabilitiesCanvas } from './js/spatial-canvas.js';

document.addEventListener('DOMContentLoaded', () => {
  initTextSplits();
  initHeroBg();
  initMotionSystem();
  initInteractions();
  initScrollParticles();
  initSpatialCapabilitiesCanvas();
});
