import Lenis from 'lenis';

/**
 * A MOUSE WHEEL LIKE A TOUCHPAD. A touchpad sends many small steps, so the page glides. A wheel sends one big step
 * per click, and the page would go in jerks. Here every click of the wheel goes into a purse, and the purse is
 * emptied into Lenis little by little, frame by frame. Touchpads already do this by themselves and are left alone.
 */
const EMPTY = 0.085; // seconds until most of the purse is spent
const REACH = 1.3; // one click of the wheel goes a little further

/** One click of a wheel is always 120 in wheelDelta, whatever the zoom of the page is. */
const isClick = (e) => e.deltaMode === 1 || (Math.abs(e.deltaY) >= 40 && Math.abs(e.wheelDeltaY || 0) >= 120 && e.wheelDeltaY % 120 === 0);

function createWheel() {
  let purse = 0;
  return {
    /** For Lenis: false means "I take this one". */
    take({ deltaY, event }, lenis) {
      if (event.type !== 'wheel' || !event.cancelable || event.ctrlKey || event.shiftKey || !deltaY) return true;
      if (!isClick(event)) {
        purse = 0;
        return true;
      }
      if (lenis.isStopped || lenis.isLocked || event.composedPath().some((n) => n.hasAttribute?.('data-lenis-prevent'))) return true;
      event.preventDefault();
      // The other way round: what is left of the old way does not count any more
      if (purse * deltaY < 0) purse = 0;
      purse += deltaY * REACH;
      return false;
    },
    /** Every frame, before Lenis moves; seconds since the last one. */
    spend(lenis, seconds) {
      if (!purse) return;
      const part = Math.abs(purse) < 0.5 ? purse : purse * (1 - Math.exp(-seconds / EMPTY));
      purse -= part;
      lenis.scrollTo(lenis.targetScroll + part, { programmatic: false, lerp: lenis.options.lerp });
    },
    drop() {
      purse = 0;
    },
  };
}

/**
 * The scroll of a computer: Lenis, with the wheel above.
 * respectReducedMotion is off, because Windows with "Animation effects" off would switch the smooth wheel off without
 * a word. Whoever wants less motion has the switch in the footer, like for everything else on this site.
 */
export function createMouseScroll(still) {
  const wheel = createWheel();
  const lenis = new Lenis({
    lerp: still ? 1 : 0.088,
    smoothWheel: !still,
    wheelMultiplier: 1.05,
    respectReducedMotion: false,
    virtualScroll: (data) => still || wheel.take(data, lenis),
  });
  // A click on a link, the scrollbar or a key wins over what is left of the wheel
  const go = lenis.scrollTo;
  lenis.scrollTo = (to, options = {}) => {
    if (options.programmatic !== false) wheel.drop();
    return go.call(lenis, to, options);
  };
  ['pointerdown', 'keydown'].forEach((n) => window.addEventListener(n, wheel.drop, { passive: true }));
  const raf = lenis.raf;
  let before = 0;
  lenis.raf = (time) => {
    wheel.spend(lenis, Math.min(time - before, 60) / 1000);
    before = time;
    raf(time);
  };
  return lenis;
}
