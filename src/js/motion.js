import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { drawAgain, runPreloader } from './preloader.js';
import { initHeroScroll } from './hero.js';
import { initSee } from './see.js';
import { initAbout } from './about.js';
import { initPhone } from './phone.js';
import { initCaseJumps, initCases } from './cases.js';
import { initApproach } from './approach.js';
import { initSectionMotion } from './sections.js';
import { initGift } from './gift.js';
import { initRun } from './run.js';
import { createNativeScroll } from './native-scroll.js';
import { createMouseScroll } from './wheel.js';
import { follow, phone, touch } from './quality.js';

gsap.registerPlugin(ScrollTrigger);

let lenisInstance = null;

/**
 * Motion is on for everyone by default, by the owner's choice. A quiet footer switch
 * keeps a calm version for visitors who get motion-sick, and that choice is remembered.
 */
const MOTION_KEY = 'parthiv-motion';

export function motionReduced() {
  try {
    return localStorage.getItem(MOTION_KEY) === 'still';
  } catch {
    return false;
  }
}

function initMotionSwitch(reduced) {
  document.querySelectorAll('[data-motion-toggle]').forEach((btn) => {
    btn.textContent = reduced ? 'Turn motion on' : 'Turn motion off';
    btn.addEventListener('click', () => {
      try {
        localStorage.setItem(MOTION_KEY, reduced ? 'full' : 'still');
      } catch {
        return;
      }
      window.scrollTo(0, 0);
      window.location.reload();
    });
  });
}

/**
 * Initializes Lenis inertial smooth scrolling, GSAP ScrollTrigger choreography,
 * side chapter rail sync, and section entrances without scroll-thread GC churn.
 */
export function initMotionSystem() {
  const reduced = motionReduced();
  document.documentElement.dataset.motion = reduced ? 'still' : 'active';
  document.documentElement.classList.toggle('is-still', reduced);
  ScrollTrigger.config({ ignoreMobileResize: true });
  initMotionSwitch(reduced);

  // Under a finger the page scrolls by itself (native-scroll.js); a mouse gets Lenis, also in a narrow window
  lenisInstance = touch ? createNativeScroll() : createMouseScroll(reduced);

  lenisInstance.stop();
  lenisInstance.on('scroll', (e) => {
    ScrollTrigger.update();
    const vel = e?.velocity || 0;
    if (Math.abs(vel) > 0.35) {
      window.dispatchEvent(new CustomEvent('parthiv:scroll-vel', { detail: { vel } }));
      if (Math.abs(vel) > 2.2) {
        window.dispatchEvent(new CustomEvent('parthiv:webgl-impulse', { detail: { vel: Math.max(-0.04, Math.min(0.04, vel * 0.0028)) } }));
      }
    }
  });

  gsap.ticker.add((time) => {
    lenisInstance?.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);

  if (!reduced) {
    initHeroScroll();
    initSee();
    initAbout();
    initRun();
  }

  initPhone(getLenis, reduced);
  initSmoothAnchors();
  initCaseJumps(getLenis);
  initScrollProgressAndThemes();

  runPreloader(() => {
    lenisInstance?.start();
    ScrollTrigger.refresh();
  }, () => {
    lenisInstance?.stop();
    window.scrollTo(0, 0);
  });
  document.querySelector('[data-draw-again]')?.addEventListener('click', drawAgain);

  initCounters();

  // Decorative motion. The calm version shows the finished layout instead.
  if (!reduced) {
    initPaperAmbienceMotion();
    initKineticHeadings();
    initChapterCurtains();
    initAmbientOrbs();
    initCases();
    initApproach(getLenis);
    initSectionMotion();
    initImmersiveParallax();
  }

  initGift();

  document.fonts?.ready?.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh());
}

export function getLenis() {
  return lenisInstance;
}

function initSmoothAnchors() {
  document.querySelectorAll('a[href^="#"], [data-scroll-top]').forEach((trigger) => {
    trigger.addEventListener('click', (event) => {
      const href = trigger.getAttribute('href');
      // The hero is pinned while it plays, so "go to hero" means the top of the page
      const isTopBtn = trigger.hasAttribute('data-scroll-top') || href === '#hero';

      if (!isTopBtn && (!href || href === '#')) return;
      event.preventDefault();

      const targetEl = isTopBtn ? document.body : document.querySelector(href);
      if (!targetEl) return;

      if (lenisInstance) {
        lenisInstance.scrollTo(isTopBtn ? 0 : targetEl, {
          offset: 0,
          duration: 1.2,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        });
      } else {
        targetEl.scrollIntoView({ behavior: 'smooth' });
      }

      if (href === '#main-content') {
        targetEl.focus({ preventScroll: true });
      }
    });
  });
}

function initScrollProgressAndThemes() {
  const progressBar = document.querySelector('[data-scroll-progress]');
  const orbProgress = document.querySelector('[data-orb-progress]');
  const header = document.querySelector('[data-header]');
  const railDots = Array.from(document.querySelectorAll('[data-rail-target]'));
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));

  if (progressBar) {
    gsap.to(progressBar, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: document.documentElement,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.12,
      },
    });
  }

  ScrollTrigger.create({
    trigger: document.documentElement,
    start: '48px top',
    end: 'bottom bottom',
    onToggle: (self) => header?.classList.toggle('is-scrolled', self.isActive),
  });

  if (orbProgress) {
    gsap.fromTo(
      orbProgress,
      { strokeDashoffset: 176 },
      {
        strokeDashoffset: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: document.documentElement,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.12,
        },
      }
    );
  }

  document.querySelectorAll('[data-section-theme]').forEach((section, idx, all) => {
    const tone = section.getAttribute('data-section-theme');
    const chapter = section.getAttribute('data-chapter');
    const id = section.dataset.navAs ? 'see' : section.id;
    // Ends early when it has a second part with its own colour, or when the next chapter slides over it
    const inner = section.querySelector('[data-section-theme]') || document.querySelector(section.dataset.coveredBy || 'none');
    const isLast = idx === all.length - 1;

    const isHero = id === 'hero';
    ScrollTrigger.create({
      // The hero is pinned, so its chapter runs from the page top until the next one arrives
      trigger: isHero ? '#see' : section,
      start: isHero ? -1 : 'top 45%',
      endTrigger: inner || (isHero ? '#see' : section),
      end: inner || isHero ? 'top 45%' : isLast ? 'bottom top' : 'bottom 45%',
      // A fast jump can enter and leave a chapter in one step; only the one on screen counts
      onEnter: (self) => self.isActive && syncHeader(section.dataset.liveTone || tone, chapter, id),
      onEnterBack: (self) => self.isActive && syncHeader(section.dataset.liveTone || tone, chapter, id),
    });
  });

  function syncHeader(sectionTone, chapter, key) {
    const id = key === 'see' ? 'hero' : key === 'after' ? 'contact' : key || 'gift'; // "How I see it" belongs to the opening
    const tone = sectionTone;
    if (header && tone) header.setAttribute('data-theme-tone', tone);
    const teleChapter = document.querySelector('[data-tele-chapter]');
    if (teleChapter && chapter) teleChapter.textContent = chapter;
    if (id && railDots.length) {
      railDots.forEach((dot) => {
        dot.classList.toggle('is-active', dot.dataset.railTarget === id);
      });
    }
    if (id && navLinks.length) {
      navLinks.forEach((link) => {
        link.classList.toggle('is-active', link.getAttribute('href') === `#${id === 'gift' ? 'contact' : id}`);
      });
    }
  }
}

/**
 * Kinetic editorial headings: every dark-section `section-heading` gets a
 * clip-masked character rise on entry plus a scroll-scrubbed counter-drift
 * across the section's scroll span. Runs on chars produced by text-split.js.
 * Skipped entirely under prefers-reduced-motion.
 */
function initKineticHeadings() {
  if (motionReduced()) return;

  const headings = document.querySelectorAll(
    '#work .section-heading, #approach .section-heading, #contact .section-heading'
  );

  headings.forEach((heading) => {
    const chars = Array.from(heading.querySelectorAll('.k-char'));
    if (!chars.length) return;

    const emChars = chars.filter((c) => c.closest('em'));
    const mainChars = chars.filter((c) => !c.closest('em'));

    const groups = emChars.length && mainChars.length ? [mainChars, emChars] : [chars];

    groups.forEach((group, gi) => {
      gsap.from(group, {
        yPercent: 118,
        rotate: 2.5,
        duration: 0.9,
        stagger: 0.016 + gi * 0.05,
        ease: 'expo.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: heading,
          start: 'top 86%',
          toggleActions: 'play none none reverse',
        },
      });
    });

    // Scrubbed vertical counter-drift so the type keeps breathing while scrolling
    gsap.fromTo(
      heading,
      { y: 12 },
      {
        y: -12,
        ease: 'none',
        scrollTrigger: {
          trigger: heading.closest('section'),
          start: 'top bottom',
          end: 'bottom top',
          scrub: follow,
        },
      }
    );
  });
}

function initPaperAmbienceMotion() {
  document.querySelectorAll('[data-paper-watermark]').forEach((mark, idx) => {
    const parent = mark.closest('[data-paper-canvas]');
    if (!parent) return;
    gsap.fromTo(
      mark,
      { xPercent: idx % 2 === 0 ? -9 : 9 },
      {
        xPercent: idx % 2 === 0 ? 9 : -9,
        ease: 'none',
        scrollTrigger: {
          trigger: parent,
          start: 'top bottom',
          end: 'bottom top',
          scrub: follow,
        },
      }
    );
  });

  if (!window.matchMedia('(pointer: fine)').matches) return;

  document.querySelectorAll('[data-paper-canvas]').forEach((sec) => {
    const paperSpot = sec.querySelector('.paper-spotlight');
    if (!paperSpot) return;

    let rect = sec.getBoundingClientRect();
    const ro = new ResizeObserver(() => {
      rect = sec.getBoundingClientRect();
    });
    ro.observe(sec);

    gsap.set(paperSpot, { xPercent: -50, yPercent: -50, x: rect.width * 0.5, y: rect.height * 0.35 });
    const spotX = gsap.quickTo(paperSpot, 'x', { duration: 0.3, ease: 'power3.out' });
    const spotY = gsap.quickTo(paperSpot, 'y', { duration: 0.3, ease: 'power3.out' });

    sec.addEventListener(
      'pointerenter',
      () => {
        rect = sec.getBoundingClientRect();
        paperSpot.classList.add('is-active');
      },
      { passive: true }
    );

    sec.addEventListener(
      'pointermove',
      (e) => {
        spotX(e.clientX - rect.left);
        spotY(e.clientY - rect.top);
      },
      { passive: true }
    );

    sec.addEventListener('pointerleave', () => {
      paperSpot.classList.remove('is-active');
    });
  });

  const quoteCard = document.querySelector('[data-quote-spotlight]');
  if (quoteCard) {
    let qRect = quoteCard.getBoundingClientRect();
    const qRo = new ResizeObserver(() => {
      qRect = quoteCard.getBoundingClientRect();
    });
    qRo.observe(quoteCard);

    quoteCard.addEventListener('pointerenter', () => {
      qRect = quoteCard.getBoundingClientRect();
    }, { passive: true });

    let qPending = false;
    let qx = 50;
    let qy = 50;
    quoteCard.addEventListener(
      'pointermove',
      (e) => {
        qx = ((e.clientX - qRect.left) / Math.max(1, qRect.width)) * 100;
        qy = ((e.clientY - qRect.top) / Math.max(1, qRect.height)) * 100;
        if (qPending) return;
        qPending = true;
        requestAnimationFrame(() => {
          qPending = false;
          quoteCard.style.setProperty('--qmx', `${qx.toFixed(1)}%`);
          quoteCard.style.setProperty('--qmy', `${qy.toFixed(1)}%`);
        });
      },
      { passive: true }
    );
  }
}

function initCounters() {
  document.querySelectorAll('[data-count-to]').forEach((el) => {
    const target = Number(el.dataset.countTo || 0);
    const obj = { val: 0 };
    ScrollTrigger.create({
      trigger: el,
      start: 'top 90%',
      once: true,
      onEnter: () => {
        gsap.to(obj, {
          val: target,
          duration: 1.35,
          ease: 'power2.out',
          onUpdate: () => {
            el.textContent = String(Math.round(obj.val));
          },
        });
      },
    });
  });
}

/**
 * Chapter curtain rules: every section header draws its gold rule across the
 * page on entry (scrubbed, like a lens wiping open). Paper sections use ink.
 */
function initChapterCurtains() {
  document.querySelectorAll('.section-header-row').forEach((row) => {
    const isPaper = !!row.closest('[data-paper-canvas]');
    gsap.fromTo(
      row,
      { '--header-rule-scale': 0 },
      {
        '--header-rule-scale': 1,
        ease: 'none',
        scrollTrigger: {
          trigger: row,
          start: 'top 92%',
          end: 'top 58%',
          scrub: follow,
        },
      }
    );
    row.classList.toggle('header-rule-ink', isPaper);
  });
}

/**
 * Ambient depth orbs: two blurred light layers per dark section, each drifting
 * at a different scroll rate for a multi-plane parallax bed behind content.
 */
function initAmbientOrbs() {
  if (motionReduced() || phone) return;

  const darkSections = document.querySelectorAll(
    '#story, #work, #approach'
  );

  darkSections.forEach((section, idx) => {
    if (section.querySelector('[data-depth-orb]')) return;

    const orbA = document.createElement('div');
    const orbB = document.createElement('div');
    orbA.className = 'depth-orb depth-orb-a';
    orbB.className = 'depth-orb depth-orb-b';
    orbA.setAttribute('aria-hidden', 'true');
    orbB.setAttribute('aria-hidden', 'true');
    section.prepend(orbB, orbA);

    // Each orb travels at its own rate + a slow perpetual float loop
    [
      [orbA, idx % 2 === 0 ? 1 : -1, -110, 130],
      [orbB, idx % 2 === 0 ? -1 : 1, -60, -90],
    ].forEach(([orb, dir, yFrom, yTo]) => {
      gsap.fromTo(
        orb,
        { y: yFrom, xPercent: dir * -6 },
        {
          y: yTo,
          xPercent: dir * 6,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'bottom top',
            scrub: follow,
          },
        }
      );
      gsap.to(orb, {
        x: dir * 34,
        duration: gsap.utils.random(7, 11),
        yoyo: true,
        repeat: -1,
        ease: 'sine.inOut',
      });
    });
  });
}

/**
 * Work live stage: pointer-tracked 3D tilt on the project preview so the
 * exhibition panel leans toward the cursor, with a light-reset on leave.
 */

/**
 * Orchestrates continuous compositor-only multi-plane parallax & depth transitions
 * across every chapter while preserving sticky layout integrity and 120fps frame pacing.
 */
function initImmersiveParallax() {
  if (motionReduced()) return;

  // Background monumental section watermarks glide opposite to scroll flow
  document.querySelectorAll('[data-parallax-watermark]').forEach((mark, idx) => {
    const host = mark.closest('section');
    if (!host) return;
    gsap.fromTo(
      mark,
      { xPercent: idx % 2 === 0 ? -12 : 12, y: -28 },
      {
        xPercent: idx % 2 === 0 ? 12 : -12,
        y: 36,
        ease: 'none',
        scrollTrigger: {
          trigger: host,
          start: 'top bottom',
          end: 'bottom top',
          scrub: follow,
        },
      }
    );
  });
}

