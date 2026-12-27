import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { follow, phone } from './quality.js';

/**
 * SELECTED PROJECTS: sticky cards that stack, each with a small scene that plays
 * with the scroll. Stacking itself is plain CSS (position: sticky), so the section
 * still works if this file never runs. Only transform and opacity are animated.
 */

// Each builder adds "from" tweens on a 0..1 timeline; the CSS is the finished frame
export const SCENES = {
  udaan(tl, $) {
    tl.from($('.pass-1'), { x: '20cqw', y: '30cqh', rotate: 5, duration: 0.5 }, 0)
      .from($('.pass-2'), { x: '4cqw', y: '44cqh', rotate: -9, duration: 0.5 }, 0.1)
      .from($('.pass-3'), { x: '-10cqw', y: '60cqh', rotate: -12, duration: 0.5 }, 0.2)
      .from($('[data-tick]'), { scale: 0, rotate: -50, transformOrigin: '50% 50%', duration: 0.18, ease: 'back.out(2)' }, 0.62)
      .from($('[data-tick] path'), { strokeDashoffset: 1, autoRound: false, duration: 0.18 }, 0.74);
  },
  kaviq(tl, $) {
    const from = [
      { x: '-22cqw', y: '10cqh', rotate: -14 },
      { y: '-46cqh', rotate: 10 },
      { y: '58cqh', rotate: -9 },
      { x: '26cqw', y: '20cqh', rotate: 16 },
      { x: '-16cqw', y: '52cqh', rotate: 12 },
    ];
    $('[data-kv]').forEach((tile, i) => tl.from(tile, { ...from[i], duration: 0.55 }, i * 0.05));
    tl.from($('[data-draw]'), { strokeDashoffset: 1, autoRound: false, duration: 0.35, ease: 'none' }, 0.5)
      .from($('.kv-v b'), { yPercent: 60, duration: 0.3 }, 0.5)
      .from($('.kv-q .orb'), { rotate: -220, duration: 0.7 }, 0.3)
      .from($('.kv-q .tail'), { scale: 0, duration: 0.2, ease: 'back.out(2)' }, 0.75);
  },
  'dcode-institute'(tl, $) {
    const lines = $('[data-dc-line]');
    tl.from($('.dc-page'), { y: '14cqh', duration: 0.4 }, 0).from($('[data-dc-code]'), { x: '-12cqw', y: '10cqh', duration: 0.4 }, 0);
    $('[data-dc-block]').forEach((block, i) => {
      const at = 0.2 + i * 0.18;
      tl.from(lines[i], { opacity: 0, x: -14, duration: 0.1 }, at)
        .from(block, { yPercent: 104, duration: 0.24 }, at + 0.05)
        .from(block.children, { opacity: 0, y: 18, duration: 0.12 }, at + 0.17);
    });
  },
  'kaviq-clinic'(tl, $) {
    tl.from($('.ph'), { y: '26cqh', rotate: -6, duration: 0.4 }, 0);
    $('[data-msg]').forEach((msg, i) => tl.from(msg, { scale: 0.5, opacity: 0, y: 16, duration: 0.12, ease: 'back.out(1.7)' }, 0.22 + i * 0.12));
    tl.from($('[data-desk]'), { x: '56cqw', rotate: 14, duration: 0.24 }, 0.78);
  },
  'personal-knowledge-ai'(tl, $) {
    const from = [
      { x: '-44cqw', y: '-30cqh', rotate: -40 },
      { y: '-54cqh', rotate: 26 },
      { x: '40cqw', y: '-34cqh', rotate: 44 },
      { x: '-40cqw', y: '40cqh', rotate: 34 },
      { x: '40cqw', y: '44cqh', rotate: -36 },
    ];
    $('[data-note]').forEach((note, i) => tl.from(note, { ...from[i], duration: 0.6 }, i * 0.03));
    tl.from($('[data-answer]'), { scale: 0.7, opacity: 0, duration: 0.24, ease: 'back.out(1.4)' }, 0.58)
      .from($('[data-answer] > *'), { y: 16, opacity: 0, stagger: 0.07, duration: 0.14 }, 0.7);
  },
};

// The same on a desk and on a phone; only a phone on its side is too low for it (cases.css has the same rule)
const STACKED = '(min-width: 62rem) and (min-height: 38rem), (max-width: 61.99rem) and (min-height: 30rem)';

export function initCaseJumps(getLenis) {
  const stack = document.querySelector('[data-case-stack]');
  if (!stack) return;
  const cases = Array.from(stack.querySelectorAll('[data-case]'));

  document.querySelectorAll('[data-case-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const index = cases.findIndex((c) => c.dataset.case === btn.dataset.caseJump);
      if (index < 0) return;
      // A stuck card reports its stuck position, so add up the cards before it instead
      let top = stack.getBoundingClientRect().top + window.scrollY;
      cases.slice(0, index).forEach((c) => {
        const next = parseFloat(getComputedStyle(c).marginBottom) || parseFloat(getComputedStyle(stack).rowGap) || 0;
        top += c.offsetHeight + next;
      });
      const offset = window.matchMedia(STACKED).matches ? parseFloat(getComputedStyle(cases[0]).top) - window.innerHeight * 0.27 : 90;
      const y = top - offset;
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(y, { duration: 1.4 });
      else window.scrollTo(0, y);
    });
  });
}

export function initCases() {
  const stack = document.querySelector('[data-case-stack]');
  if (!stack) return;
  const cases = Array.from(stack.querySelectorAll('[data-case]'));
  const mm = gsap.matchMedia();

  // The dark that falls on a card when the next one comes
  cases.forEach((card) => {
    const shade = document.createElement('i');
    shade.className = 'case-shade';
    card.querySelector('.case-card').append(shade);
  });

  mm.add({ stacked: STACKED, any: 'all' }, (ctx) => {
    const { stacked } = ctx.conditions;

    cases.forEach((card, i) => {
      const scene = card.querySelector('.case-scene');
      const $ = (sel) => Array.from(scene.querySelectorAll(sel));
      const tl = gsap.timeline({
        defaults: { ease: 'power2.out' },
        scrollTrigger: {
          trigger: stacked ? card : scene,
          start: stacked ? 'top 78%' : 'top 88%',
          end: () => `+=${Math.round(window.innerHeight * (!stacked ? 0.62 : phone ? 0.74 : 0.92))}`,
          scrub: 0.5,
          invalidateOnRefresh: true,
          // Its parts are layers of their own only while they move
          onToggle: ({ isActive }) => scene.classList.toggle('is-moving', isActive),
        },
      });
      SCENES[card.dataset.case]?.(tl, $);

      if (!stacked || i === 0) return;
      // As this card slides over the previous one, that one steps back into the dark
      const behind = cases[i - 1].querySelector('.case-card');
      gsap
        .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: card, start: 'top 92%', end: 'top 12%', scrub: follow } })
        .to(behind, { scale: 0.92, y: -18 }, 0)
        .to(behind.querySelector('.case-shade'), { opacity: 0.72 }, 0);
    });
  });

  if (!window.matchMedia('(pointer: fine)').matches) return;
  cases.forEach((card) => {
    const rig = card.querySelector('.scene-rig');
    const x = gsap.quickTo(rig, 'x', { duration: 0.8, ease: 'power3.out' });
    const y = gsap.quickTo(rig, 'y', { duration: 0.8, ease: 'power3.out' });
    card.addEventListener(
      'pointermove',
      (e) => {
        x((e.clientX / window.innerWidth - 0.5) * -26);
        y((e.clientY / window.innerHeight - 0.5) * -18);
      },
      { passive: true }
    );
    card.addEventListener('pointerleave', () => {
      x(0);
      y(0);
    });
  });

  ScrollTrigger.refresh();
}
