import gsap from 'gsap';

/**
 * HOW AN IDEA BECOMES REAL: one small product, a chai ordering app, goes from a
 * sentence on a note to something in people's hands while the page scrolls.
 * The CSS holds the finished picture; this file plays the way there.
 */
const COUNT = 5;

export function initApproach(getLenis) {
  const section = document.querySelector('[data-ap-track]');
  const scene = section?.querySelector('.ap-scene');
  if (!scene) return;

  section.classList.add('is-story');
  const $ = (name) => scene.querySelectorAll(`[data-ap-${name}]`);
  const steps = Array.from(section.querySelectorAll('[data-ap-step]'));
  let active = 0;

  const tl = gsap.timeline({
    defaults: { ease: 'power2.inOut' },
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.6,
      onUpdate: ({ progress }) => {
        const now = Math.min(COUNT - 1, Math.floor(progress * COUNT));
        if (now === active) return;
        active = now;
        steps.forEach((s, i) => s.classList.toggle('is-active', i === now));
      },
    },
  });

  // One unit per step
  tl.fromTo($('phone'), { opacity: 0.35, scale: 0.86 }, { opacity: 1, scale: 0.94, duration: 0.45 }, 0.72)
    .fromTo($('note'), { x: 0, y: 0, scale: 1.45, rotate: -5 }, { x: '-28cqw', y: '-27cqh', scale: 0.85, rotate: -10, duration: 0.5 }, 0.72)
    // Plan
    .from('.ap-wire i', { scaleX: 0, transformOrigin: '0 50%', duration: 0.2, stagger: 0.07, ease: 'power2.out' }, 0.98)
    .from('[data-ap-plan] path', { strokeDashoffset: 1, autoRound: false, duration: 0.25, stagger: 0.14, ease: 'none' }, 1.3)
    .from('[data-ap-plan] span', { opacity: 0, duration: 0.1, stagger: 0.14 }, 1.42)
    .to('[data-ap-plan]', { opacity: 0, duration: 0.14 }, 1.86)
    // Design: the note has done its job, colour is poured over the drawing
    .to($('note'), { x: '-8cqw', y: '-10cqh', scale: 0.3, opacity: 0, duration: 0.3, ease: 'power2.in' }, 1.84)
    .fromTo($('ui'), { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.5 }, 1.9)
    .from('.ap-ui .ap-chai', { rotate: -24, scale: 0.5, duration: 0.42, ease: 'back.out(2)', transformOrigin: '50% 100%' }, 2.28)
    // Build
    .fromTo($('phone'), { rotate: 0, x: 0 }, { rotate: 5, x: '11cqw', duration: 0.42 }, 2.88)
    .from($('code'), { x: '-30cqw', rotate: -10, opacity: 0, duration: 0.36, ease: 'power3.out' }, 2.95)
    .from('[data-ap-code] span', { opacity: 0, x: -16, duration: 0.12, stagger: 0.12 }, 3.18)
    .from('.ap-ui [data-ap-steam] path', { strokeDashoffset: 60, opacity: 0, duration: 0.3, stagger: 0.06 }, 3.35)
    // Launch
    .to($('code'), { x: '-22cqw', rotate: -12, opacity: 0, duration: 0.28, ease: 'power2.in' }, 3.84)
    .to($('phone'), { rotate: 0, x: 0, scale: 1, duration: 0.42 }, 3.92)
    .to($('order'), { scale: 0.92, duration: 0.07, yoyo: true, repeat: 1 }, 4.2)
    .from($('clone')[0], { x: 0, xPercent: 0, rotate: 0, scale: 0.7, duration: 0.42, ease: 'back.out(1.4)' }, 4.12)
    .from($('clone')[1], { x: 0, xPercent: 0, rotate: 0, scale: 0.7, duration: 0.42, ease: 'back.out(1.4)' }, 4.12)
    .fromTo($('clone'), { opacity: 0 }, { opacity: 1, duration: 0.04 }, 4.1)
    .from($('toast'), { y: '-34cqh', scale: 0.8, opacity: 0, duration: 0.3, ease: 'back.out(1.6)' }, 4.36)
    .to({}, { duration: 0.01 }, 4.99);

  steps.forEach((step, i) => {
    step.addEventListener('click', () => {
      const top = section.getBoundingClientRect().top + window.scrollY;
      const room = section.offsetHeight - window.innerHeight;
      getLenis()?.scrollTo(top + (room * (i + 0.78)) / COUNT, { duration: 1.4 });
    });
  });
}
