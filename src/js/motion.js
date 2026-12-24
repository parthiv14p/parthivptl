import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { runCrazyPreloader } from './preloader.js';
import { sfx } from './sfx.js';

gsap.registerPlugin(ScrollTrigger);

let lenisInstance = null;

/**
 * Initializes Lenis inertial smooth scrolling, GSAP ScrollTrigger choreography,
 * side chapter rail sync, and section entrances without scroll-thread GC churn.
 */
export function initMotionSystem() {
  document.documentElement.dataset.motion = 'active';
  try {
    localStorage.removeItem('parthiv-motion');
  } catch {
    // ignore storage errors
  }

  lenisInstance = new Lenis({
    lerp: 0.088,
    smoothWheel: true,
    wheelMultiplier: 1.05,
  });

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

  initSmoothAnchors();
  initScrollProgressAndThemes();

  runCrazyPreloader(() => {
    lenisInstance?.start();
    ScrollTrigger.refresh();
    sfx.playChord();
    playHeroEntrance();
  });

  initHeroScrollAndPointer();
  // Wire pointer + gyroscope reactive portrait halo and silhouette lighting
  initPaperAmbienceMotion();
  initStoryScrub();
  initVelocityEffects();
  initKineticHeadings();
  initSkillsChipCascade();
  initAboutMotion();
  initCounters();
  initWorkAndLabMotion();
  initContactTerminalMotion();
  initImmersiveParallax();
  initFooterMotion();

  document.fonts?.ready?.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh());
}

export function getLenis() {
  return lenisInstance;
}

function playHeroEntrance() {
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.from('.hero-name-col .k-char', {
    y: 40,
    rotate: 4,
    duration: 0.85,
    stagger: 0.028,
    clearProps: 'transform',
  })
    .from(
      '.hero-discipline-strip > *',
      {
        y: 16,
        duration: 0.5,
        stagger: 0.05,
        clearProps: 'transform',
      },
      '-=0.45'
    )
    .from(
      '.hero-portrait-img',
      {
        y: 40,
        scale: 0.94,
        duration: 0.95,
        clearProps: 'transform',
      },
      0.06
    )
    .from(
      '.hero-intro-col > *',
      {
        y: 26,
        duration: 0.72,
        stagger: 0.08,
        clearProps: 'transform',
      },
      0.12
    );
}

function initSmoothAnchors() {
  document.querySelectorAll('a[href^="#"], [data-scroll-top]').forEach((trigger) => {
    trigger.addEventListener('click', (event) => {
      const href = trigger.getAttribute('href');
      const isTopBtn = trigger.hasAttribute('data-scroll-top');

      if (!isTopBtn && (!href || href === '#')) return;
      event.preventDefault();

      const targetEl = isTopBtn ? document.body : document.querySelector(href);
      if (!targetEl) return;

      if (lenisInstance) {
        lenisInstance.scrollTo(isTopBtn ? 0 : targetEl, {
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
  const chapterPill = document.querySelector('[data-chapter-pill]');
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

  const footerTrigger = document.querySelector('[data-footer]');
  document.querySelectorAll('[data-section-theme]').forEach((section, idx, all) => {
    const tone = section.getAttribute('data-section-theme');
    const chapter = section.getAttribute('data-chapter');
    const id = section.getAttribute('id');
    const isContactBeforeFooter = id === 'contact' && footerTrigger && section.contains(footerTrigger);
    const isLast = idx === all.length - 1;

    ScrollTrigger.create({
      trigger: section,
      start: 'top 45%',
      endTrigger: isContactBeforeFooter ? footerTrigger : section,
      end: isContactBeforeFooter ? 'top 45%' : isLast ? 'bottom top' : 'bottom 45%',
      onEnter: () => syncHeader(tone, chapter, id),
      onEnterBack: () => syncHeader(tone, chapter, id),
    });
  });

  function syncHeader(tone, chapter, id) {
    if (header && tone) header.setAttribute('data-theme-tone', tone);
    if (chapterPill && chapter) chapterPill.textContent = chapter;
    const teleChapter = document.querySelector('[data-tele-chapter]');
    if (teleChapter && chapter) teleChapter.textContent = chapter;
    if (id && railDots.length) {
      railDots.forEach((dot) => {
        dot.classList.toggle('is-active', dot.dataset.railTarget === id);
      });
    }
    if (id && navLinks.length) {
      navLinks.forEach((link) => {
        link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`);
      });
    }
  }
}

function initHeroScrollAndPointer() {
  const hero = document.querySelector('#hero');
  const heroStage = document.querySelector('[data-hero-stage]');
  const parallaxImg = document.querySelector('[data-hero-parallax]');
  const portraitImgEl = document.querySelector('.hero-portrait-img');
  const watermark = document.querySelector('[data-hero-watermark]');
  const nameCol = document.querySelector('.hero-name-col');
  const introCol = document.querySelector('.hero-intro-col');
  const coordsEl = document.querySelector('[data-hero-coords]');

  if (!hero) return;

  // Apply horizontal split parallax ONLY on wide multi-column desktop screens;
  // mobile stacked text remains stationary while scrolling down for crisp readability.
  const mm = gsap.matchMedia();
  mm.add('(min-width: 64rem)', () => {
    const heroScrollTl = gsap.timeline({
      scrollTrigger: {
        trigger: hero,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      },
    });

    if (nameCol) heroScrollTl.to(nameCol, { x: -78, y: -62, rotate: -1.35, ease: 'none' }, 0);
    if (introCol) heroScrollTl.to(introCol, { x: 78, y: -78, rotate: 1.35, ease: 'none' }, 0);
    if (heroStage) heroScrollTl.to(heroStage, { scale: 1.11, y: 78, ease: 'none' }, 0);
    if (watermark) heroScrollTl.to(watermark, { xPercent: -16, y: 112, scale: 1.1, ease: 'none' }, 0);
    const eyebrow = hero.querySelector('.hero-eyebrow');
    if (eyebrow) heroScrollTl.to(eyebrow, { y: -38, opacity: 0.12, ease: 'none' }, 0);
    hero.querySelectorAll('.hero-discipline-strip .proof-pill').forEach((pill, idx) => {
      heroScrollTl.to(pill, { y: -(22 + idx * 18), ease: 'none' }, 0);
    });
  });

  const haloEl = heroStage?.querySelector('.hero-shader-halo');
  const groundEl = heroStage?.querySelector('.hero-portrait-ground');
  const haloX = haloEl ? gsap.quickTo(haloEl, 'x', { duration: 0.35, ease: 'power3.out' }) : null;
  const haloY = haloEl ? gsap.quickTo(haloEl, 'y', { duration: 0.35, ease: 'power3.out' }) : null;
  const groundX = groundEl ? gsap.quickTo(groundEl, 'x', { duration: 0.3, ease: 'power2.out' }) : null;

  let lastCoordText = '';
  function updateStageLighting(nx, ny, sourceTag = '120HZ') {
    haloX?.(nx * 56);
    haloY?.(ny * 36);
    groundX?.(-nx * 18);
    if (coordsEl) {
      const sign = nx >= 0 ? '+' : '';
      const nextCoord = `AXIS ${sign}${nx.toFixed(2)} // ${sourceTag}`;
      if (nextCoord !== lastCoordText) {
        lastCoordText = nextCoord;
        coordsEl.textContent = nextCoord;
      }
    }
  }

  if (parallaxImg && window.matchMedia('(pointer: fine)').matches) {
    let heroRect = hero.getBoundingClientRect();
    const heroRo = new ResizeObserver(() => {
      heroRect = hero.getBoundingClientRect();
    });
    heroRo.observe(hero);

    const imgX = gsap.quickTo(parallaxImg, 'x', { duration: 0.38, ease: 'power3.out' });
    const imgY = gsap.quickTo(parallaxImg, 'y', { duration: 0.38, ease: 'power3.out' });
    const markX = watermark ? gsap.quickTo(watermark, 'x', { duration: 0.55, ease: 'power3.out' }) : null;
    const markY = watermark ? gsap.quickTo(watermark, 'y', { duration: 0.55, ease: 'power3.out' }) : null;

    hero.addEventListener('pointerenter', () => {
      heroRect = hero.getBoundingClientRect();
    }, { passive: true });

    hero.addEventListener(
      'pointermove',
      (e) => {
        const nx = (e.clientX - heroRect.left) / Math.max(1, heroRect.width) - 0.5;
        const ny = (e.clientY - heroRect.top) / Math.max(1, heroRect.height) - 0.5;
        imgX(nx * 24);
        imgY(ny * 12);
        markX?.(-nx * 36);
        markY?.(-ny * 18);
        updateStageLighting(nx, ny, '120HZ');
      },
      { passive: true }
    );

    hero.addEventListener('pointerleave', () => {
      imgX(0);
      imgY(0);
      markX?.(0);
      markY?.(0);
      updateStageLighting(0, 0, '120HZ');
    });
  } else if (
    parallaxImg &&
    typeof window.DeviceOrientationEvent !== 'undefined' &&
    typeof window.DeviceOrientationEvent.requestPermission !== 'function'
  ) {
    let gyroPending = false;
    let lastNx = 0;
    let lastNy = 0;
    window.addEventListener(
      'deviceorientation',
      (e) => {
        if (e.gamma == null || e.beta == null) return;
        lastNx = Math.max(-0.5, Math.min(0.5, e.gamma / 75));
        lastNy = Math.max(-0.5, Math.min(0.5, (e.beta - 35) / 75));
        if (gyroPending) return;
        gyroPending = true;
        requestAnimationFrame(() => {
          gyroPending = false;
          updateStageLighting(lastNx, lastNy, 'GYRO');
          gsap.set(parallaxImg, { x: lastNx * 14, y: lastNy * 8 });
        });
      },
      { passive: true }
    );
  }
}

function initStoryScrub() {
  const storySection = document.querySelector('#story');
  const storySpotlight = storySection?.querySelector('.story-spotlight');
  const words = document.querySelectorAll('[data-scrub-words] .s-word');

  if (storySection && storySpotlight && window.matchMedia('(pointer: fine)').matches) {
    let rect = storySection.getBoundingClientRect();
    const ro = new ResizeObserver(() => {
      rect = storySection.getBoundingClientRect();
    });
    ro.observe(storySection);

    gsap.set(storySpotlight, { xPercent: -50, yPercent: -50, x: rect.width * 0.5, y: rect.height * 0.45 });
    const spotX = gsap.quickTo(storySpotlight, 'x', { duration: 0.3, ease: 'power3.out' });
    const spotY = gsap.quickTo(storySpotlight, 'y', { duration: 0.3, ease: 'power3.out' });

    storySection.addEventListener(
      'pointerenter',
      () => {
        rect = storySection.getBoundingClientRect();
        storySpotlight.classList.add('is-active');
      },
      { passive: true }
    );

    storySection.addEventListener(
      'pointermove',
      (e) => {
        spotX(e.clientX - rect.left);
        spotY(e.clientY - rect.top);
      },
      { passive: true }
    );

    storySection.addEventListener('pointerleave', () => {
      storySpotlight.classList.remove('is-active');
    });
  }

  if (words.length) {
    gsap.fromTo(
      words,
      { opacity: 0.2, y: 12 },
      {
        opacity: 1,
        y: 0,
        stagger: 0.06,
        ease: 'none',
        scrollTrigger: {
          trigger: '#story',
          start: 'top 80%',
          end: 'center 46%',
          scrub: true,
        },
      }
    );
  }

  const pillars = document.querySelectorAll('#story .phil-pillar');
  if (pillars.length) {
    gsap.from(pillars, {
      y: 22,
      opacity: 0.22,
      duration: 0.65,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.philosophy-pillars-strip',
        start: 'top 88%',
        toggleActions: 'play none none reverse',
      },
    });
  }
}

/**
 * Kinetic editorial headings: every dark-section `section-heading` gets a
 * clip-masked character rise on entry plus a scroll-scrubbed counter-drift
 * across the section's scroll span. Runs on chars produced by text-split.js.
 * Skipped entirely under prefers-reduced-motion.
 */
function initKineticHeadings() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const headings = document.querySelectorAll(
    '#capabilities .section-heading, #work .section-heading, #lab .section-heading, #approach .section-heading'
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
      { y: 26 },
      {
        y: -26,
        ease: 'none',
        scrollTrigger: {
          trigger: heading.closest('section'),
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      }
    );
  });
}

function initVelocityEffects() {
  // Bidirectional compositor-driven marquees with velocity skew momentum + glide rate
  const band = document.querySelector('[data-marquee-band]');
  if (!band) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tracks = Array.from(band.querySelectorAll('.marquee-track'));
  const skewQuick = prefersReduced ? null : gsap.quickTo(band, 'skewX', { duration: 0.35, ease: 'power3.out' });
  let isHovering = false;
  let boostResetTimer = null;

  const setPlaybackRate = (rate) => {
    const safeRate = Math.max(0.35, Math.min(2.6, rate));
    tracks.forEach((track) => {
      track.getAnimations?.().forEach((anim) => {
        try {
          anim.playbackRate = safeRate;
        } catch {
          // ignore unsupported rate mutation
        }
      });
    });
  };

  band.addEventListener('pointerenter', () => {
    isHovering = true;
    setPlaybackRate(0.5);
  });

  band.addEventListener('pointerleave', () => {
    isHovering = false;
    setPlaybackRate(1);
    skewQuick?.(0);
  });

  ScrollTrigger.create({
    trigger: band,
    start: 'top bottom',
    end: 'bottom top',
    onUpdate: (self) => {
      if (isHovering) return;
      const rawV = self.getVelocity();
      const absV = Math.min(1800, Math.abs(rawV));
      skewQuick?.(Math.max(-1.6, Math.min(1.6, rawV * 0.0012)));
      const nextRate = 1 + (absV / 1800) * 1.45;
      if (nextRate > 1.06) {
        setPlaybackRate(nextRate);
        clearTimeout(boostResetTimer);
        boostResetTimer = setTimeout(() => {
          if (!isHovering) setPlaybackRate(1);
          skewQuick?.(0);
        }, 160);
      }
    },
  });
}

function initAboutMotion() {
  const aboutSection = document.querySelector('#about');
  const revealStage = document.querySelector('[data-about-reveal]');
  const visualCol = aboutSection?.querySelector('.about-visual-col');
  if (!aboutSection || !revealStage) return;

  const headerRow = aboutSection.querySelector('.section-header-paper');
  const dossierTag = aboutSection.querySelector('.about-dossier-header .mono-tag');
  const headingChars = Array.from(aboutSection.querySelectorAll('.about-editorial-heading .k-char'));
  const scrubWords = Array.from(aboutSection.querySelectorAll('.about-scrub-word'));
  const deckCaption = aboutSection.querySelector('.deck-caption');
  const identityFoot = aboutSection.querySelector('.about-identity-foot');
  const cleanQuote = aboutSection.querySelector('.about-clean-quote');
  const lensTabs = Array.from(aboutSection.querySelectorAll('.about-lens-tab'));
  const lensPanels = aboutSection.querySelector('.about-lens-panels');
  const datums = Array.from(aboutSection.querySelectorAll('.origin-datum'));

  // 1. Section Header & Left 4-Photo Deck continuous scroll-linked glide
  if (headerRow) {
    gsap.from(headerRow, {
      y: 18,
      opacity: 0.35,
      duration: 0.55,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: aboutSection,
        start: 'top 90%',
        toggleActions: 'play none none reverse',
      },
    });
  }

  gsap.fromTo(
    revealStage,
    { scale: 0.89, y: 58, rotationX: 7, rotationY: -5, transformPerspective: 1300 },
    {
      scale: 1,
      y: 0,
      rotationX: 0,
      rotationY: 0,
      transformPerspective: 1300,
      ease: 'none',
      scrollTrigger: {
        trigger: aboutSection,
        start: 'top 94%',
        end: 'top 36%',
        scrub: true,
      },
    }
  );

  // Subtle counter-parallax between left photo column and right dossier copy (desktop multi-col)
  if (visualCol) {
    ScrollTrigger.create({
      trigger: revealStage,
      start: 'top 84%',
      once: true,
      onEnter: () => {
        window.dispatchEvent(new CustomEvent('parthiv:about-deck-fan'));
      },
    });
  }

  // 2. Deck caption & identity footer slide in without trapping at opacity 0
  if (deckCaption || identityFoot) {
    gsap.from([deckCaption, identityFoot].filter(Boolean), {
      y: 18,
      opacity: 0.35,
      duration: 0.6,
      stagger: 0.08,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.deck-controls-bar',
        start: 'top 94%',
        toggleActions: 'play none none reverse',
      },
    });
  }

  // 3. About Header Tag + Kinetic Character Cascade
  if (dossierTag) {
    gsap.from(dossierTag, {
      x: -22,
      opacity: 0.35,
      duration: 0.55,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.about-dossier-col',
        start: 'top 88%',
        toggleActions: 'play none none reverse',
      },
    });
  }

  if (headingChars.length) {
    gsap.from(headingChars, {
      y: 30,
      scaleY: 0.86,
      rotate: 3,
      opacity: 0.24,
      duration: 0.68,
      stagger: 0.018,
      ease: 'expo.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.about-dossier-col',
        start: 'top 88%',
        toggleActions: 'play none none reverse',
      },
    });
  }

  // 4. Word-by-Word Scroll-Scrubbed Illumination across prose (always finishes cleanly at opacity: 1)
  if (scrubWords.length) {
    gsap.fromTo(
      scrubWords,
      { opacity: 0.24, y: 8 },
      {
        opacity: 1,
        y: 0,
        stagger: 0.02,
        ease: 'none',
        scrollTrigger: {
          trigger: '.about-clean-prose',
          start: 'top 90%',
          end: 'top 44%',
          scrub: true,
        },
      }
    );
  }

  // 5. Quote, Lens Tabs & Metrics cascade choreography
  if (cleanQuote) {
    gsap.from(cleanQuote, {
      x: -22,
      opacity: 0.3,
      duration: 0.65,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: cleanQuote,
        start: 'top 94%',
        toggleActions: 'play none none reverse',
      },
    });
  }

  if (lensTabs.length) {
    gsap.from(lensTabs, {
      y: 16,
      opacity: 0.35,
      duration: 0.5,
      stagger: 0.07,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.about-lens-switcher',
        start: 'top 94%',
        toggleActions: 'play none none reverse',
      },
    });
  }

  if (lensPanels) {
    gsap.from(lensPanels, {
      y: 14,
      opacity: 0.35,
      duration: 0.52,
      delay: 0.08,
      ease: 'power2.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.about-lens-switcher',
        start: 'top 94%',
        toggleActions: 'play none none reverse',
      },
    });
  }

  if (datums.length) {
    gsap.from(datums, {
      y: 18,
      opacity: 0.35,
      duration: 0.54,
      stagger: 0.08,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.about-origin-strip',
        start: 'top 95%',
        toggleActions: 'play none none reverse',
      },
    });
  }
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
          scrub: true,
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

function initWorkAndLabMotion() {
  if (document.querySelector('.cap-track-row')) {
    gsap.from('.cap-track-row', {
      x: -22,
      opacity: 0.35,
      duration: 0.58,
      stagger: 0.08,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.cap-tracks-col',
        start: 'top 86%',
        once: true,
      },
    });
  }

  if (document.querySelector('.vault-row')) {
    gsap.from('.vault-row', {
      y: 26,
      opacity: 0.35,
      duration: 0.54,
      stagger: 0.065,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.work-index-col',
        start: 'top 86%',
        once: true,
      },
    });
  }

  if (document.querySelector('.approach-tab')) {
    gsap.from('.approach-tab', {
      y: 18,
      opacity: 0.35,
      duration: 0.48,
      stagger: 0.06,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.approach-runway-tabs',
        start: 'top 88%',
        once: true,
      },
    });
  }
}

/**
 * Page 06 Skills: stack chips cascade into their bento cards with a brand-color
 * flash, and the inspector dock note illuminates word-by-word as the grid enters.
 */
function initSkillsChipCascade() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const skills = document.querySelector('#skills');
  if (!skills) return;

  skills.querySelectorAll('.skills-bento-card').forEach((card) => {
    const chips = card.querySelectorAll('.skill-chip');
    if (!chips.length) return;

    ScrollTrigger.create({
      trigger: card,
      start: 'top 84%',
      once: true,
      onEnter: () => {
        chips.forEach((chip, i) => {
          gsap.from(chip, {
            y: 16,
            scale: 0.9,
            opacity: 0,
            duration: 0.5,
            delay: i * 0.07,
            ease: 'back.out(1.7)',
            clearProps: 'transform,opacity',
          });
        });
      },
    });
  });

  const dockNote = skills.querySelector('[data-stack-note]');
  if (dockNote) {
    const words = dockNote.textContent.trim().split(/\s+/);
    dockNote.innerHTML = words
      .map((w) => `<span class="dock-note-word">${w}</span>`)
      .join(' ');
    gsap.fromTo(
      dockNote.querySelectorAll('.dock-note-word'),
      { opacity: 0.2, y: 6 },
      {
        opacity: 1,
        y: 0,
        stagger: 0.035,
        ease: 'none',
        scrollTrigger: {
          trigger: '.skills-top-header',
          start: 'top 88%',
          end: 'top 42%',
          scrub: true,
        },
      }
    );
  }
}

/**
 * Page 09 Contact: commission-desk choreography.
 * Left editorial column cascades in; the brief terminal "boots" — header,
 * fields and submit stagger like a console powering on, then a single gold
 * scanline sweep crosses the terminal shell. Scrubbed ambient gold halo
 * drifts behind the form while the section is in view.
 */
function initContactTerminalMotion() {
  const contact = document.querySelector('#contact');
  if (!contact) return;

  const statusItems = contact.querySelectorAll('.contact-status-strip > *');
  const leftItems = contact.querySelectorAll(
    '.contact-left > .contact-title, .contact-left > .contact-lead, .contact-left > .scope-picker-block, .contact-left > .copy-email-row, .contact-left > .social-links-row'
  );
  const terminal = contact.querySelector('.contact-form');
  const terminalHead = terminal?.querySelector('.terminal-head');
  const fields = terminal ? Array.from(terminal.querySelectorAll('.form-field')) : [];
  const submitBtn = terminal?.querySelector('.submit-btn');
  const terminalDots = terminal?.querySelectorAll('.terminal-dots span');

  if (statusItems.length) {
    gsap.from(statusItems, {
      y: -14,
      opacity: 0,
      duration: 0.5,
      stagger: 0.09,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: { trigger: contact, start: 'top 78%', toggleActions: 'play none none reverse' },
    });
  }

  if (leftItems.length) {
    gsap.from(leftItems, {
      y: 30,
      opacity: 0,
      duration: 0.7,
      stagger: 0.09,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: { trigger: '.contact-grid', start: 'top 80%', toggleActions: 'play none none reverse' },
    });
  }

  if (terminal && fields.length) {
    const bootTl = gsap.timeline({
      paused: true,
      defaults: { ease: 'power3.out' },
    });

    if (terminalHead) {
      bootTl.from(terminalHead, { y: -12, opacity: 0, duration: 0.4, clearProps: 'transform,opacity' });
    }
    if (terminalDots?.length) {
      bootTl.from(
        terminalDots,
        { scale: 0, duration: 0.3, stagger: 0.07, ease: 'back.out(2.4)', clearProps: 'transform' },
        0.15
      );
    }
    fields.forEach((field, i) => {
      bootTl.from(
        field,
        { y: 18, opacity: 0, duration: 0.45, clearProps: 'transform,opacity' },
        0.22 + i * 0.13
      );
    });
    if (submitBtn) {
      bootTl.from(
        submitBtn,
        { y: 14, opacity: 0, scale: 0.96, duration: 0.5, clearProps: 'transform,opacity' },
        0.22 + fields.length * 0.13
      );
    }

    // One-shot gold scanline sweep across the terminal shell after boot
    const scanline = document.createElement('span');
    scanline.className = 'terminal-scanline';
    scanline.setAttribute('aria-hidden', 'true');
    terminal.appendChild(scanline);

    ScrollTrigger.create({
      trigger: terminal,
      start: 'top 76%',
      once: true,
      onEnter: () => {
        bootTl.play();
        gsap.fromTo(
          scanline,
          { yPercent: -140, opacity: 0.85 },
          {
            yPercent: 950,
            duration: 1.15,
            ease: 'power2.inOut',
            delay: 0.55,
            onComplete: () => scanline.remove(),
          }
        );
      },
    });
  }
}

/**
 * Orchestrates continuous compositor-only multi-plane parallax & depth transitions
 * across every chapter while preserving sticky layout integrity and 120fps frame pacing.
 */
function initImmersiveParallax() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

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
          scrub: true,
        },
      }
    );
  });

  // Marquee horizontal counter-glide layers on scroll
  document.querySelectorAll('[data-marquee-parallax]').forEach((layer) => {
    const dir = Number(layer.dataset.marqueeParallax || 1);
    gsap.fromTo(
      layer,
      { x: -dir * 68 },
      {
        x: dir * 68,
        ease: 'none',
        scrollTrigger: {
          trigger: '#story',
          start: 'center bottom',
          end: 'bottom top',
          scrub: true,
        },
      }
    );
  });

  // Page 02 Story: inner card gently scales/floats without breaking sticky parent column
  const philCard = document.querySelector('.phil-lens-card');
  if (philCard) {
    gsap.fromTo(
      philCard,
      { y: 40, scale: 0.93, rotationY: 5, transformPerspective: 1200 },
      {
        y: 0,
        scale: 1,
        rotationY: 0,
        transformPerspective: 1200,
        ease: 'none',
        scrollTrigger: {
          trigger: '#story',
          start: 'top 88%',
          end: 'top 30%',
          scrub: true,
        },
      }
    );
  }

  // Page 04 Capabilities: track rows glide + spatial 3D stage perspective zoom & orbit twist
  document.querySelectorAll('.cap-track-row').forEach((row, i) => {
    gsap.fromTo(
      row,
      { x: -34 - i * 6, opacity: 0.72 },
      {
        x: 0,
        opacity: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: row,
          start: 'top 96%',
          end: 'top 72%',
          scrub: true,
        },
      }
    );
  });

  const capStage = document.querySelector('.cap-spatial-stage');
  const orbitRing = document.querySelector('.spatial-orbit-ring');
  if (capStage) {
    gsap.fromTo(
      capStage,
      { scale: 0.9, y: 38, rotationY: -7, transformPerspective: 1300 },
      {
        scale: 1,
        y: 0,
        rotationY: 0,
        transformPerspective: 1300,
        ease: 'none',
        scrollTrigger: {
          trigger: '#capabilities',
          start: 'top 90%',
          end: 'top 34%',
          scrub: true,
        },
      }
    );
  }
  if (orbitRing) {
    gsap.to(orbitRing, {
      rotation: 125,
      ease: 'none',
      scrollTrigger: {
        trigger: '#capabilities',
        start: 'top bottom',
        end: 'bottom top',
        scrub: true,
      },
    });
  }

  // Page 05 Work: staggered vault row motion + exhibition stage 3D perspective focus
  document.querySelectorAll('.vault-row').forEach((row, i) => {
    gsap.fromTo(
      row,
      { x: -24 - i * 4, y: 22, opacity: 0.72 },
      {
        x: 0,
        y: 0,
        opacity: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: row,
          start: 'top 96%',
          end: 'top 72%',
          scrub: true,
        },
      }
    );
  });

  const workStage = document.querySelector('.work-live-stage');
  if (workStage) {
    gsap.fromTo(
      workStage,
      { scale: 0.91, y: 40, rotationY: -6, transformPerspective: 1300 },
      {
        scale: 1,
        y: 0,
        rotationY: 0,
        transformPerspective: 1300,
        ease: 'none',
        scrollTrigger: {
          trigger: '#work',
          start: 'top 88%',
          end: 'top 32%',
          scrub: true,
        },
      }
    );
  }

  // Page 07 Approach: blueprint stage horizontal curtain reveal + phase number parallax
  const approachNum = document.querySelector('[data-approach-num]');
  const approachShell = document.querySelector('[data-approach-deck]');
  const approachStage = document.querySelector('[data-approach-panel]');
  if (approachShell) {
    gsap.fromTo(
      approachShell,
      { scale: 0.95, y: 38 },
      {
        scale: 1,
        y: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: '#approach',
          start: 'top 90%',
          end: 'top 38%',
          scrub: true,
        },
      }
    );
  }
  if (approachStage) {
    gsap.fromTo(
      approachStage,
      { clipPath: 'inset(0% 14% 0% 14% round 1.5rem)' },
      {
        clipPath: 'inset(0% 0% 0% 0% round 1.5rem)',
        ease: 'none',
        clearProps: 'clipPath',
        scrollTrigger: {
          trigger: '#approach',
          start: 'top 92%',
          end: 'top 52%',
          scrub: true,
        },
      }
    );
  }
  if (approachNum) {
    gsap.fromTo(
      approachNum,
      { y: 28 },
      {
        y: -28,
        ease: 'none',
        scrollTrigger: {
          trigger: '#approach',
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      }
    );
  }

  // Page 08 Studio Lab: aperture clip expansion + top-row horizontal glide
  const kineticStage = document.querySelector('[data-kinetic-stage]');
  const labTopbar = document.querySelector('[data-lab-topbar]');
  if (kineticStage) {
    gsap.fromTo(
      kineticStage,
      { scale: 0.94, y: 40, clipPath: 'inset(3% 4% 3% 4% round 1.5rem)' },
      {
        scale: 1,
        y: 0,
        clipPath: 'inset(0% 0% 0% 0% round 1.5rem)',
        ease: 'none',
        clearProps: 'clipPath',
        scrollTrigger: {
          trigger: '#lab',
          start: 'top 92%',
          end: 'top 42%',
          scrub: true,
        },
      }
    );
  }
  if (labTopbar) {
    gsap.fromTo(
      labTopbar,
      { y: 24, opacity: 0.72 },
      {
        y: 0,
        opacity: 1,
        ease: 'none',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#lab',
          start: 'top 92%',
          end: 'top 56%',
          scrub: true,
        },
      }
    );
  }

  // Responsive multi-column parallax depth (Desktop >= 58rem vs Tablet/Mobile)
  const mm = gsap.matchMedia();

  mm.add('(min-width: 58rem)', () => {
    // Page 03 About: heavy portrait column vs lighter editorial dossier counter-parallax
    const aboutVisual = document.querySelector('.about-visual-col');
    const aboutDossier = document.querySelector('.about-dossier-col');
    if (aboutVisual) {
      gsap.fromTo(
        aboutVisual,
        { y: 54 },
        {
          y: -32,
          ease: 'none',
          scrollTrigger: {
            trigger: '#about',
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    }
    if (aboutDossier) {
      gsap.fromTo(
        aboutDossier,
        { y: 18 },
        {
          y: -22,
          ease: 'none',
          scrollTrigger: {
            trigger: '#about',
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    }

    // Page 06 Skills: pronounced 3-column Bento parallax + subtle counter-tilt
    const skillCards = Array.from(document.querySelectorAll('.skills-bento-card'));
    skillCards.forEach((card, i) => {
      const col = i % 3;
      const travel = col === 1 ? 62 : col === 2 ? 34 : 22;
      const tiltStart = col === 0 ? -0.9 : col === 2 ? 0.9 : 0;
      const tiltEnd = col === 0 ? 0.9 : col === 2 ? -0.9 : 0;
      gsap.fromTo(
        card,
        { y: travel, rotate: tiltStart },
        {
          y: -travel,
          rotate: tiltEnd,
          ease: 'none',
          scrollTrigger: {
            trigger: '#skills',
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    });

    // Page 09 Contact: split column vertical depth separation
    const contactLeft = document.querySelector('.contact-left');
    const contactRight = document.querySelector('.contact-right');
    if (contactLeft) {
      gsap.fromTo(
        contactLeft,
        { y: 36 },
        {
          y: -20,
          ease: 'none',
          scrollTrigger: {
            trigger: '#contact',
            start: 'top bottom',
            end: 'bottom bottom',
            scrub: true,
          },
        }
      );
    }
    if (contactRight) {
      gsap.fromTo(
        contactRight,
        { y: 74, rotationY: -3.5, transformPerspective: 1300 },
        {
          y: -26,
          rotationY: 0,
          transformPerspective: 1300,
          ease: 'none',
          scrollTrigger: {
            trigger: '#contact',
            start: 'top bottom',
            end: 'bottom bottom',
            scrub: true,
          },
        }
      );
    }
  });

  mm.add('(max-width: 57.99rem)', () => {
    document.querySelectorAll('.skills-bento-card').forEach((card) => {
      gsap.fromTo(
        card,
        { y: 30, opacity: 0.45, scale: 0.95 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: card,
            start: 'top 94%',
            end: 'top 60%',
            scrub: true,
          },
        }
      );
    });
  });

  // Footer Parallax Veil, Centerpiece Expansion, Glow Surge & Stamp Orbit
  const footer = document.querySelector('[data-footer]');
  const stampRing = document.querySelector('.footer-stamp-ring');
  const footerCenter = document.querySelector('.footer-center-type');
  const footerGlow = document.querySelector('.footer-glow');
  if (footerCenter && footer) {
    gsap.fromTo(
      footerCenter,
      { y: 40, scale: 0.92 },
      {
        y: 0,
        scale: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: footer,
          start: 'top bottom',
          end: 'bottom bottom',
          scrub: true,
        },
      }
    );
  }
  if (footerGlow && footer) {
    gsap.fromTo(
      footerGlow,
      { opacity: 0.35, scale: 0.85 },
      {
        opacity: 1,
        scale: 1.08,
        ease: 'none',
        scrollTrigger: {
          trigger: footer,
          start: 'top bottom',
          end: 'bottom bottom',
          scrub: true,
        },
      }
    );
  }
  if (stampRing && footer) {
    gsap.fromTo(
      stampRing,
      { rotate: -48 },
      {
        rotate: 48,
        ease: 'none',
        scrollTrigger: {
          trigger: footer,
          start: 'top bottom',
          end: 'bottom bottom',
          scrub: true,
        },
      }
    );
  }
}

function initFooterMotion() {
  const footer = document.querySelector('[data-footer]');
  const footerWord = document.querySelector('[data-footer-word]');
  if (!footer || !footerWord) return;

  gsap.fromTo(
    footer,
    { y: 36 },
    {
      y: 0,
      ease: 'none',
      scrollTrigger: {
        trigger: footer,
        start: 'top bottom',
        end: 'bottom bottom',
        scrub: true,
      },
    }
  );

  gsap.from(footerWord.querySelectorAll('.k-char'), {
    y: 22,
    duration: 0.52,
    stagger: 0.022,
    ease: 'power3.out',
    clearProps: 'transform',
    scrollTrigger: {
      trigger: '.footer-col-center',
      start: 'top 92%',
      once: true,
    },
  });
}
