import gsap from 'gsap';
import { borrowThread } from './run.js';
import { phone as small } from './quality.js';

/**
 * ABOUT: one line. On white paper it draws Parthiv in a single stroke; a sun grows behind him,
 * he turns real, and the same line runs on around him and draws his story. In the end it carries
 * the visitor's own drawing. Then he stays where he is, and the next chapter slides over him (.work-section). Everything hangs on one scrubbed timeline.
 */
export function initAbout() {
  const section = document.querySelector('#about');
  const scene = section?.querySelector('[data-ln-scene]');
  if (!scene) return;
  const header = document.querySelector('[data-header]');
  const $ = (sel) => section.querySelectorAll(sel);
  const [title, glasses, n1, n2, n3, n4, yours] = $('[data-ln-note]');
  const phone = window.innerWidth < 832;
  const run = section.querySelector(`.ln-back.ln-${phone ? 'tall' : 'wide'} [data-ln-run]`);
  const LENGTH = 8;
  section.classList.add('is-live');
  section.style.height = `${200 + LENGTH * 62}svh`; // the last 100 are for the next chapter, which covers this one

  // How much of the line is needed to reach the end of each little drawing
  const stops = phone ? [0.277, 0.516, 0.748, 0.947] : [0.263, 0.456, 0.639, 0.842];

  const setTone = (tone) => {
    if (section.dataset.liveTone === tone) return;
    section.dataset.liveTone = tone;
    const box = section.getBoundingClientRect();
    const line = window.innerHeight * 0.45;
    if (box.top <= line && box.bottom - window.innerHeight > line) header?.setAttribute('data-theme-tone', tone);
  };
  setTone('paper');
  const secret = section.querySelector('[data-ln-s]');
  const love = initSecret(run, secret);

  const tl = gsap.timeline({
    // autoRound would round the line to whole numbers, and it runs from 1 to 0
    defaults: { ease: 'none', autoRound: false },
    scrollTrigger: { trigger: section, start: 'top 35%', end: 'bottom bottom+=100%', scrub: 0.6, onToggle: ({ isActive }) => borrowThread('about', isActive) },
    onUpdate: () => {
      setTone(tl.time() > 2.12 ? 'gold' : 'paper');
      yours.inert = tl.time() < 7;
      const drawn = tl.time() > 5.28 && tl.time() < 6.4;
      secret.classList.toggle('is-ready', drawn);
      if (!drawn) love(false);
    },
  });
  const enter = (el, at) => tl.fromTo(el, { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.28, ease: 'power2.out' }, at);
  const leave = (el, at) => tl.to(el, { autoAlpha: 0, y: -18, duration: 0.2, ease: 'power1.in' }, at);

  // 1. The thread of the page leaves the edge and draws him
  tl.fromTo($('[data-ln-lead]'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.34 }, 0)
    .to($('[data-ln-lead]'), { strokeDashoffset: -1, duration: 0.4 }, 0.95)
    .fromTo($('[data-ln-body]'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.1, ease: 'sine.inOut' }, 0.28)
    .fromTo($('[data-ln-face]'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.35 }, 1.1);
  leave(title, 1.4);
  // 2. He is real, and the sun comes up behind him
  tl.fromTo($('[data-ln-sun]'), { scale: 0 }, { scale: small ? 5 : 1, duration: 0.65, ease: 'power2.in' }, 1.68)
    .fromTo($('[data-ln-me]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.24 }, 1.46)
    .to($('[data-ln-draw]'), { autoAlpha: 0, duration: 0.2 }, 1.68)
    .fromTo($('[data-ln-disc]'), { scale: 0 }, { scale: 1, duration: 0.45, ease: 'back.out(1.5)' }, 2.25);
  enter(glasses, 2.3);
  leave(glasses, 2.9);
  // 3. The same line goes round him and tells the story
  [n1, n2, n3, n4].forEach((note, i) => {
    const t = 2.95 + i * 0.86;
    tl.fromTo(run, { strokeDashoffset: i ? 1 - stops[i - 1] : 1 }, { strokeDashoffset: 1 - stops[i], duration: 0.62, ease: 'sine.inOut', immediateRender: i === 0 }, t);
    enter(note, t + 0.42);
    if (phone) leave(note, t + 0.86);
  });
  // 4. It runs out, comes back from the other side, and carries what the visitor drew
  if (!phone) [n1, n2, n3, n4].forEach((note, i) => leave(note, 6.42 + i * 0.05));
  tl.to(run, { strokeDashoffset: -1, duration: 0.55, ease: 'power1.in' }, 6.45)
    .fromTo($('[data-ln-string]'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.55, ease: 'power1.inOut' }, 6.55)
    .fromTo($('[data-ln-yours]'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.5, ease: 'sine.inOut' }, 6.85);
  enter(yours, 7.08);
  tl.to(yours, { duration: 0.01 }, LENGTH - 0.01); // a short rest at the end
  yours.inert = true;

  // The picture loads before the visitor arrives
  new IntersectionObserver(([entry], io) => {
    if (!entry.isIntersecting) return;
    io.disconnect();
    section.querySelector('img').loading = 'eager';
  }, { rootMargin: '150% 0px' }).observe(section);

  if (window.matchMedia('(pointer: fine)').matches) {
    const near = gsap.quickTo(section.querySelector('[data-ln-me]'), 'x', { duration: 0.9, ease: 'power3.out' });
    const far = gsap.quickTo(section.querySelector('[data-ln-disc]'), 'x', { duration: 1.2, ease: 'power3.out' });
    section.addEventListener('pointermove', (e) => {
      const x = tl.time() > 2.3 ? e.clientX / window.innerWidth - 0.5 : 0; // the drawing and the photo must match first
      near(x * 14);
      far(x * -34);
    }, { passive: true });
  }
}

/** The S turns into a heart for a moment. Both shapes are built from the same curves. */
function initSecret(run, spot) {
  const fill = run.parentElement.querySelector('[data-ln-heart]');
  const words = document.querySelector('[data-ln-words]').parentElement;
  const numbers = (d) => d.match(/-?\d*\.?\d+/g).map(Number);
  const letter = numbers(run.getAttribute('d'));
  const heart = numbers(run.dataset.heart);
  const commands = run.getAttribute('d').match(/[a-z][^a-z]*/gi).map((c) => [c[0], numbers(c).length]);
  const state = { p: 0 };
  const shape = () => {
    let i = 0;
    const d = commands.map(([c, n]) => c + letter.slice(i, i + n).map((v) => (v + (heart[i++] - v) * state.p).toFixed(1)).join(' ')).join('');
    run.setAttribute('d', d);
  };
  let on = false;
  let timer = 0;
  const set = (yes) => {
    if (yes === on) return;
    on = yes;
    clearTimeout(timer);
    words.classList.toggle('is-loved', yes);
    gsap.to(state, { p: yes ? 1 : 0, duration: yes ? 0.6 : 0.45, ease: 'power2.inOut', overwrite: true, onUpdate: shape });
    gsap.killTweensOf(fill);
    if (yes) {
      gsap
        .timeline()
        .fromTo(fill, { opacity: 1, scale: 0, svgOrigin: fill.dataset.at }, { scale: 1, duration: 0.5, ease: 'back.out(2)' }, 0.48)
        .to(fill, { scale: 1.16, duration: 0.14, yoyo: true, repeat: 5, repeatDelay: 0.12, ease: 'sine.inOut' }, 1.2);
      timer = setTimeout(() => set(false), 7000);
    } else gsap.to(fill, { scale: 0, duration: 0.3, ease: 'power2.in' });
  };
  spot.addEventListener('click', () => set(true));
  return set;
}
