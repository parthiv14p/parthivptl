import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motionReduced } from './motion.js';
import { createPortrait } from './portrait.js';
import { drawing, onDrawing, toPath } from './drawing.js';
import { createEdge } from './edge.js';
import { LEAP } from './figures.js';
import { createLamp } from './lamp.js';
import { PENCIL } from './pencil.js';
import { initClock } from './patan.js';
import { calm, follow, phone as small, watchSpeed } from './quality.js';

/** dive: how far the camera is into the glasses, 0..1. calm: 1 keeps every layer at rest. covered: the paper hides all. */
export const view = { dive: 0, calm: 0, covered: false };
/** On the hero the header has no colour of its own. */
function initTop() {
  const header = document.querySelector('[data-header]');
  header?.setAttribute('data-theme-tone', 'gold');
  const top = () => header?.classList.toggle('on-hero', window.scrollY < 5);
  window.addEventListener('scroll', top, { passive: true });
  top();
}

const lamp = createLamp();
let edge = null;

/** What stands on one side is copied to the other, exactly on top, so it changes its colour at the edge. */
function copyWords(hero) {
  const [real, idea] = ['[data-real]', '[data-idea-side]'].map((q) => hero.querySelector(q));
  hero.querySelectorAll('[data-both]').forEach((el) => {
    const copy = el.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    copy.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    copy.querySelectorAll('a, button').forEach((n) => { n.tabIndex = -1; });
    if (real.contains(el)) idea.append(copy);
    else real.insertBefore(copy, real.querySelector('.hz-him-move'));
  });
}

/**
 * HERO: "I turn ideas into websites." Black is the idea: his name and he himself are only pencil lines.
 * Yellow is the real thing. The visitor moves the edge between them (edge.js).
 * Every layer follows the pointer at its own depth; the photo itself turns a little, and one lamp lights it (portrait.js).
 */
export function initHero() {
  const hero = document.querySelector('#hero');
  const img = hero?.querySelector('.hero-portrait-img');
  const canvas = hero?.querySelector('[data-hero-portrait]');
  if (!canvas) return;
  // What the visitor drew is on his bag, also in pencil
  hero.querySelector('[data-pencil]').innerHTML = `${PENCIL}<svg class="hz-bag" x="212" y="704" width="104" height="104" viewBox="0 0 100 100"><path pathLength="1" transform="rotate(17 50 50)"/></svg>`;
  copyWords(hero);
  const bag = hero.querySelector('.hz-bag path');
  onDrawing(() => bag.setAttribute('d', toPath(drawing.strokes)));
  initClock(hero);
  initTop();
  const grip = hero.querySelector('[data-grip]');
  edge = createEdge(hero, hero.querySelector('[data-real]'), grip);
  edge.resize();
  new ResizeObserver(() => edge.resize()).observe(hero);
  document.fonts?.ready?.then(() => edge.resize());
  const still = motionReduced();

  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const layers = gsap.utils.toArray('[data-depth]', hero).map((el) => {
    const d = Number(el.dataset.depth);
    return { d, x: gsap.quickSetter(el, 'x', 'px'), y: gsap.quickSetter(el, 'y', 'px') };
  });
  const s = { x: 0, y: 0, tx: 0, ty: 0, over: false };
  let portrait = null;

  createPortrait(canvas, img, { who: { ...LEAP, turn: [0.012, 0.006] }, lamp }).then((p) => {
    portrait = p;
    p.resize();
    p.draw(0, 0);
    hero.classList.add('has-depth');
    new ResizeObserver(() => { p.resize(); p.draw(0, 0); }).observe(canvas);
    if (still) onDrawing(() => p.draw(0, 0));
  }, () => {});
  canvas.addEventListener('webglcontextlost', () => { portrait = null; hero.classList.remove('has-depth'); });

  // The calm version: the edge stays at its place, or goes where the arrow keys put it
  let by = 0; // where the visitor holds the edge
  let touched = -9; // when he did that
  edge.hold((v) => {
    by = v;
    touched = gsap.ticker.time;
    if (still) { edge.s.by = v; edge.frame(1); }
  });
  if (still) return;
  const words = gsap.fromTo(hero.querySelectorAll('.hz-words'), { xPercent: 0 }, { xPercent: -50, duration: 46, ease: 'none', repeat: -1 });
  const resting = () => gsap.ticker.time - touched > 4 && !s.over && !view.covered && view.dive < 0.005 && !document.hidden;
  setInterval(() => edge.show(resting), 9000);
  if (fine) {
    hero.addEventListener('pointermove', (e) => {
      s.over = true;
      by = 0;
      s.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      s.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { s.over = false; });
  }

  // Too slow? Then the canvases take fewer pixels (quality.js)
  const watch = watchSpeed(() => {
    portrait?.resize();
  });
  // The photo costs the most, so a phone draws it in every second frame, and not at all while the camera moves
  const light = calm(() => portrait?.draw(s.x * s.free, s.y * s.free));
  const frame = (time, delta) => {
    if (view.covered) return;
    if (!document.documentElement.classList.contains('is-arriving') && view.dive < 0.02) watch(delta);
    // Nobody is pointing (or it is a phone): he looks around slowly by himself
    if (!s.over) {
      s.tx = Math.sin(time * 0.55) * 0.75;
      s.ty = Math.sin(time * 0.41 + 1) * 0.35;
    }
    const k = 1 - Math.exp(-delta / (s.over ? 150 : 420));
    s.x += (s.tx - s.x) * k;
    s.y += (s.ty - s.y) * k;
    // The camera aims at the lens, so everything goes back to rest before it moves
    const free = Math.max(0, 1 - view.dive * 6) * (1 - view.calm);
    const air = Math.sin(time * 1.25) * hero.offsetHeight * 0.009 * free; // he floats
    layers.forEach((l) => {
      l.x(fine ? -s.x * l.d * free : 0);
      l.y((fine ? -s.y * l.d * 0.5 * free : 0) + (l.d === 22 ? air : 0));
    });
    edge.s.by += ((s.over ? s.x : by) - edge.s.by) * (1 - Math.exp(-delta / 180));
    if (view.dive < 0.8) edge.frame(Math.min(delta / 1000, 0.05));
    if (view.dive < 0.8) {
      // The lamp stays on his left and above him; the pointer only moves it a part of the way
      lamp.x = -0.46 + s.x * 0.34;
      lamp.y = -0.55 + s.y * 0.24;
      s.free = free;
      if (!small || view.dive < 0.03) light(time, delta);
    }
  };
  ScrollTrigger.create({
    trigger: hero.parentElement,
    start: 'top bottom',
    end: '+=200%',
    onToggle: ({ isActive }) => {
      if (isActive) gsap.ticker.add(frame);
      else gsap.ticker.remove(frame);
      words.paused(!isActive);
    },
  });
  gsap.ticker.add(frame);
}

// Centre and size of his left lens in the picture
const LENS = { x: LEAP.lens[1][0], y: LEAP.lens[1][1], w: LEAP.lens[1][2] * 2, h: LEAP.lens[1][3] * 2 };

/** Scrolling pushes the camera into the lens until its black fills the screen; "How I see it" starts in that black. */
export function initHeroScroll() {
  const hero = document.querySelector('#hero');
  const him = hero?.querySelector('.hz-him-move');
  if (!him) return;
  const $ = (sel) => hero.querySelectorAll(sel);
  const pencil = hero.querySelector('.hz-pencil');
  const header = document.querySelector('[data-header]');
  const phone = window.innerWidth < 832;
  // On a phone the hero stands still with position: sticky, which the phone does by itself. A pin by JavaScript shakes there
  const track = hero.parentElement;
  if (small) track.classList.add('is-sticky');
  const geo = { dx: 0, dy: 0, zoom: 20 };

  // Read from layout offsets, so it stays right when the page is resized in the middle of the move
  const measure = () => {
    const vw = hero.clientWidth;
    const vh = hero.offsetHeight;
    const w = him.offsetWidth;
    const h = him.offsetHeight;
    geo.dx = vw / 2 - (him.offsetLeft + w * LENS.x);
    geo.dy = vh / 2 - (him.offsetTop + h * LENS.y);
    // 1.6 covers the round corners of the lens at the corners of the screen
    geo.zoom = 1.6 * Math.max(vw / (w * LENS.w), vh / (h * LENS.h));
    gsap.set([him, pencil], { transformOrigin: `${LENS.x * 100}% ${LENS.y * 100}%` });
  };
  measure();

  // The header is dark once the camera is in the lens
  const setTone = () => {
    const tone = view.dive > 0.56 ? 'dark' : 'gold';
    if (hero.dataset.liveTone === tone) return;
    hero.dataset.liveTone = tone;
    hero.classList.toggle('is-dark', view.dive > 0.56);
    if (view.dive < 1) header?.setAttribute('data-theme-tone', tone);
  };

  // A steady camera push is exponential in scale, not linear
  const dolly = (p) => (geo.zoom ** p - 1) / (geo.zoom - 1);

  // Everything else asks how far the picture is, not how far the finger is
  let film = null;
  const sync = () => {
    if (!film) return;
    view.dive = film.progress();
    hero.classList.toggle('is-diving', view.dive > 0.01);
    setTone();
  };

  film = gsap
    .timeline({
      defaults: { ease: 'none' },
      onUpdate: sync,
      scrollTrigger: {
        trigger: track,
        start: 'top top',
        end: () => `+=${small ? Math.round((track.offsetHeight - hero.offsetHeight) * 0.95) : Math.round(window.innerHeight * 1.6)}`,
        pin: small ? false : hero,
        anticipatePin: small ? 0 : 1,
        scrub: follow,
        refreshPriority: 10,
        invalidateOnRefresh: true,
        onRefreshInit: measure,
        onUpdate: sync,
      },
    })
    // First everything becomes real
    .to(edge.scroll, { grow: 1, duration: 0.24, ease: 'sine.inOut' }, 0)
    .to($('.hz-pencil, .hz-shade, .hz-grip'), { autoAlpha: 0, duration: 0.1 }, 0.06)
    .to($('.hz-name-move'), { x: () => -window.innerWidth * 0.2, autoAlpha: 0, duration: 0.24 }, 0)
    .to($('.hz-side-move'), { x: () => (phone ? 0 : window.innerWidth * 0.05), autoAlpha: 0, duration: phone ? 0.08 : 0.24 }, 0)
    .to($('.hz-clock'), { autoAlpha: 0, duration: 0.12 }, 0)
    .to([him, pencil], { x: () => geo.dx, y: () => geo.dy, duration: 0.5, ease: 'sine.inOut' }, 0)
    .to(him, { scale: () => geo.zoom, duration: 0.78, ease: dolly }, 0)
    .to($('[data-hero-face]'), { opacity: 1, duration: 0.14 }, 0.06)
    .to($('[data-hero-lens]'), { opacity: 1, duration: 0.2 }, 0.24)
    // What the visitor drew shines in the lens, comes closer, and makes room for "How I see it."
    .fromTo($('[data-lens-idea]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.12 }, 0.14)
    .fromTo($('[data-lens-idea] path'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.4, autoRound: false }, 0.14)
    .to($('[data-lens-idea] path'), { strokeDashoffset: -1, duration: 0.12, ease: 'power1.in', autoRound: false }, 0.545)
    // Fully inside the lens: darken the page behind it so no yellow edge is left
    .set(hero, { backgroundColor: '#0b0b0c' }, 0.78)
    .set($('.hz-page'), { visibility: 'hidden' }, 0.785)
    .set($('[data-hero-line]'), { visibility: 'visible' }, 0.64)
    .fromTo($('[data-lens-word]'), { yPercent: 125 }, { yPercent: 0, duration: 0.16, stagger: 0.05, ease: 'power3.out' }, 0.65)
    .to({}, { duration: 0.12 });
}

const ENTER = '.hz-name-move .hz-mask > *, .hero-name-rule, .hz [data-hero-in]';
const lines = () => document.querySelectorAll('[data-pencil] path');

/** Everything goes away before he is drawn (preloader.js): the whole page is black, and only an idea. */
export function restHero() {
  gsap.set(ENTER, { visibility: 'hidden' });
  gsap.set(lines(), { strokeDashoffset: 1.01 });
  gsap.set('.hz-pencil .o', { fillOpacity: 0 });
  gsap.set('[data-grip]', { autoAlpha: 0 });
  if (edge) {
    gsap.killTweensOf(edge.s);
    Object.assign(edge.s, { open: 0, sweep: 0, bend: 0, speed: 0 });
    edge.frame(0);
  }
}

let entrance = null;
/** Plays while the paper opens round him: the drawing is finished, then the yellow comes in and he is real. */
export function heroEntrance(quick) {
  entrance?.kill();
  gsap.set(ENTER, { clearProps: 'visibility' });
  const hero = document.querySelector('#hero');
  hero.classList.add('is-entering');
  document.querySelector('[data-cursor]')?.setAttribute('data-tone', 'gold'); // the paper is gone, also under a mouse that does not move
  const [outline, ...inside] = lines();
  const real = quick ? 0.85 : 1.15; // when the yellow comes
  const both = (sel) => hero.querySelectorAll(sel);
  entrance = gsap
    .timeline({ defaults: { ease: 'power4.out' }, onComplete: () => hero.classList.remove('is-entering') })
    // The line of the paper lies on this one already
    .set(outline, { strokeDashoffset: 0, fillOpacity: 1 }, 0)
    .to(inside, { strokeDashoffset: 0, duration: 0.55, ease: 'power2.out', stagger: { amount: quick ? 0.4 : 0.6 } }, 0)
    .fromTo(both('.hero-name-first'), { yPercent: 115 }, { yPercent: 0, duration: 1, clearProps: 'transform' }, 0.1)
    .fromTo(both('.hero-name-last'), { yPercent: 110 }, { yPercent: 0, duration: 1, clearProps: 'transform' }, 0.22)
    .fromTo(both('.hero-name-rule'), { scaleX: 0 }, { scaleX: 0.36, duration: 0.8, clearProps: 'transform' }, 0.5)
    .fromTo(both('[data-hero-in]'), { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, stagger: 0.05, clearProps: 'all' }, 0.3)
    .to(edge.s, { open: 1, duration: 1.2, ease: 'back.out(1.25)' }, real)
    // He jumps when he gets real
    .fromTo('.hz-him-in, .hz-pencil > div > svg', { yPercent: 0 }, { keyframes: [{ yPercent: -5, duration: 0.34, ease: 'power2.out' }, { yPercent: 0, duration: 0.75, ease: 'bounce.out' }], immediateRender: false }, real + 0.25)
    .to('[data-grip]', { autoAlpha: 1, duration: 0.5, ease: 'none' }, real + 0.95);
  return entrance;
}
