import gsap from 'gsap';
import { motionReduced } from './motion.js';
import { isEleven, skyNow } from './patan.js';

/** TOP BAR: the little live sky with the time, and the full-screen menu for small screens. */
export function initMenu() {
  const peek = document.querySelector('[data-peek]');
  const dialog = document.querySelector('#menu-dialog');
  let shown = '';
  const paint = () => {
    const sky = skyNow();
    peek?.classList.toggle('is-eleven', isEleven(sky.time));
    if (sky.time === shown) return;
    shown = sky.time;
    document.querySelectorAll('[data-peek-time]').forEach((el) => { el.textContent = sky.time; });
    [peek, dialog].forEach((el) => {
      Object.entries({ '--sky-top': sky.top, '--sky-bottom': sky.bottom, '--sky-ink': sky.ink, '--sky-sun': sky.sun, '--sky-x': sky.x.toFixed(3), '--sky-y': sky.y.toFixed(3) }).forEach(([k, v]) => el?.style.setProperty(k, v));
    });
  };
  paint();
  setInterval(paint, 1000);
  if (!dialog) return;

  const sheet = dialog.querySelector('[data-menu-sheet]');
  const words = dialog.querySelectorAll('.menu-list span');
  const rest = dialog.querySelectorAll('[data-menu-close], [data-menu-foot]');
  const still = motionReduced();
  let tl = null;

  const open = () => {
    paint();
    dialog.showModal();
    if (still) return;
    tl?.kill();
    tl = gsap
      .timeline({ defaults: { ease: 'power4.out' } })
      .fromTo(sheet, { yPercent: -100 }, { yPercent: 0, duration: 0.6 }, 0)
      .fromTo(words, { yPercent: 115 }, { yPercent: 0, duration: 0.7, stagger: 0.045 }, 0.2)
      .fromTo(rest, { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0.5);
  };
  const close = () => {
    if (still) return dialog.close();
    tl?.kill();
    tl = gsap.to(sheet, { yPercent: -100, duration: 0.45, ease: 'power3.in', onComplete: () => dialog.close() });
    return tl;
  };
  document.querySelector('[data-menu-open]')?.addEventListener('click', open);
  dialog.querySelector('[data-menu-close]').addEventListener('click', close);
  // The jump itself is made by the smooth anchors in motion.js; the menu only gets out of the way
  dialog.querySelectorAll('[data-menu-link]').forEach((a) => a.addEventListener('click', close));
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  // Turned to landscape or made wide: the normal links are back
  window.matchMedia('(min-width: 60rem)').addEventListener('change', (e) => { if (e.matches && dialog.open) dialog.close(); });
}
