import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motionReduced } from './motion.js';

const NEED = { 'a website': 'web', software: 'software', AI: 'ai', 'a brand': 'brand' };

/** WHAT HAPPENS NEXT: four steps after the letter, what the client gets, and a promise. */
export function initAfter() {
  const root = document.querySelector('[data-after]');
  if (!root) return;
  const tabs = Array.from(root.querySelectorAll('[data-get]'));
  const lists = Array.from(root.querySelectorAll('[data-list]'));
  const show = (name) => {
    tabs.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.get === name)));
    lists.forEach((l) => l.classList.toggle('is-on', l.dataset.list === name));
  };
  tabs.forEach((t) => t.addEventListener('click', () => show(t.dataset.get)));
  // What the visitor chose in the letter is chosen here too
  document.querySelectorAll('[data-contact-form] .scope-chip').forEach((chip) => chip.addEventListener('click', () => {
    const name = NEED[chip.textContent.trim()];
    if (name) show(name);
  }));

  if (motionReduced()) return;
  gsap.registerPlugin(ScrollTrigger);
  root.classList.add('is-live');
  root.querySelectorAll('[data-after-step]').forEach((step) => {
    ScrollTrigger.create({ trigger: step, start: 'top 72%', end: 'max', onToggle: ({ isActive }) => step.classList.toggle('is-on', isActive) });
  });
  gsap.fromTo(root.querySelector('[data-after-word]'), { rotation: 9, y: 90 }, { rotation: 2, y: 0, ease: 'power2.out', scrollTrigger: { trigger: '.after-deal', start: 'top 90%', end: 'top 30%', scrub: 0.5 } });
}
