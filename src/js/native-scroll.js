import gsap from 'gsap';

/**
 * The scroll of the phone itself, with the same few functions as Lenis. Lenis listens to every touch in a way
 * that makes Safari wait for JavaScript before the page may move; here nothing stands between finger and page.
 */
export function createNativeScroll() {
  const root = document.documentElement;
  const s = { y: 0 };
  const halt = () => gsap.killTweensOf(s);
  ['touchstart', 'wheel'].forEach((n) => window.addEventListener(n, halt, { passive: true }));
  return {
    raf() {},
    on() {},
    stop() {
      halt();
      root.classList.add('is-held');
    },
    start() {
      root.classList.remove('is-held');
    },
    scrollTo(target, { offset = 0, duration = 1.2 } = {}) {
      const el = typeof target === 'string' ? document.querySelector(target) : target;
      const top = typeof el === 'number' ? el : el === document.body ? 0 : el.getBoundingClientRect().top + window.scrollY;
      const max = root.scrollHeight - window.innerHeight;
      halt();
      s.y = window.scrollY;
      gsap.to(s, { y: Math.max(0, Math.min(max, top + offset)), duration, ease: 'power3.inOut', onUpdate: () => window.scrollTo({ top: s.y, behavior: 'instant' }) });
    },
  };
}
