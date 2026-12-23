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
  lenisInstance.on('scroll', ScrollTrigger.update);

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
  initAboutMotion();
  initCounters();
  initWorkAndLabMotion();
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

    if (nameCol) heroScrollTl.to(nameCol, { x: -58, y: -46, ease: 'none' }, 0);
    if (introCol) heroScrollTl.to(introCol, { x: 58, y: -62, ease: 'none' }, 0);
    if (portraitImgEl) heroScrollTl.to(portraitImgEl, { scale: 1.08, y: 42, ease: 'none' }, 0);
    if (watermark) heroScrollTl.to(watermark, { xPercent: -14, y: 95, scale: 1.08, ease: 'none' }, 0);
    const eyebrow = hero.querySelector('.hero-eyebrow');
    if (eyebrow) heroScrollTl.to(eyebrow, { y: -28, opacity: 0.15, ease: 'none' }, 0);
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
    { scale: 0.91, y: 48, rotate: -1.6 },
    {
      scale: 1,
      y: 0,
      rotate: 0,
      ease: 'none',
      scrollTrigger: {
        trigger: aboutSection,
        start: 'top 92%',
        end: 'top 38%',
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

  // Page 02 Story: inner card gently scales/floats without breaking sticky parent column
  const philCard = document.querySelector('.phil-lens-card');
  if (philCard) {
    gsap.fromTo(
      philCard,
      { y: 26, scale: 0.96 },
      {
        y: 0,
        scale: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: '#story',
          start: 'top 86%',
          end: 'top 30%',
          scrub: true,
        },
      }
    );
  }

  // Page 04 Capabilities: inner stage focus zoom + ring orbital scroll twist
  const capStage = document.querySelector('.cap-spatial-stage');
  const orbitRing = document.querySelector('.spatial-orbit-ring');
  if (capStage) {
    gsap.fromTo(
      capStage,
      { scale: 0.94, y: 28 },
      {
        scale: 1,
        y: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: '#capabilities',
          start: 'top 88%',
          end: 'top 36%',
          scrub: true,
        },
      }
    );
  }
  if (orbitRing) {
    gsap.to(orbitRing, {
      rotation: 90,
      ease: 'none',
      scrollTrigger: {
        trigger: '#capabilities',
        start: 'top bottom',
        end: 'bottom top',
        scrub: true,
      },
    });
  }

  // Page 05 Work: live exhibition stage subtly rises into crisp lock-on focus
  const workStage = document.querySelector('.work-live-stage');
  if (workStage) {
    gsap.fromTo(
      workStage,
      { scale: 0.95, y: 30 },
      {
        scale: 1,
        y: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: '#work',
          start: 'top 86%',
          end: 'top 34%',
          scrub: true,
        },
      }
    );
  }

  // Page 07 Approach: oversized numerical marker drifts inside visual pane for depth
  const approachNum = document.querySelector('[data-approach-num]');
  const approachShell = document.querySelector('[data-approach-deck]');
  if (approachShell) {
    gsap.fromTo(
      approachShell,
      { scale: 0.96, y: 32 },
      {
        scale: 1,
        y: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: '#approach',
          start: 'top 88%',
          end: 'top 38%',
          scrub: true,
        },
      }
    );
  }
  if (approachNum) {
    gsap.fromTo(
      approachNum,
      { y: 22 },
      {
        y: -22,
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

  // Page 08 Motion Lab: stage architectural rise + typographic scroll compression
  const kineticStage = document.querySelector('[data-kinetic-stage]');
  const kineticLetters = Array.from(document.querySelectorAll('[data-kinetic-word] span'));
  if (kineticStage) {
    gsap.fromTo(
      kineticStage,
      { scale: 0.95, y: 34 },
      {
        scale: 1,
        y: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: '#lab',
          start: 'top 90%',
          end: 'top 42%',
          scrub: true,
        },
      }
    );
  }
  if (kineticLetters.length) {
    const mid = (kineticLetters.length - 1) / 2;
    gsap.fromTo(
      kineticLetters,
      {
        x: (i) => (i - mid) * 14,
        y: (i) => (i % 2 === 0 ? -12 : 12),
        opacity: 0.35,
      },
      {
        x: 0,
        y: 0,
        opacity: 1,
        ease: 'none',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#lab',
          start: 'top 88%',
          end: 'center 55%',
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
        { y: 42 },
        {
          y: -26,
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
        { y: 14 },
        {
          y: -16,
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

    // Page 06 Skills: staggered 3-column Bento parallax speeds (center column travels fastest!)
    const skillCards = Array.from(document.querySelectorAll('.skills-bento-card'));
    skillCards.forEach((card, i) => {
      const col = i % 3;
      const travel = col === 1 ? 46 : col === 2 ? 26 : 14;
      gsap.fromTo(
        card,
        { y: travel },
        {
          y: -travel,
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
        { y: 30 },
        {
          y: -16,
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
        { y: 58 },
        {
          y: -24,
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
    document.querySelectorAll('.skills-bento-card').forEach((card, i) => {
      gsap.fromTo(
        card,
        { y: 26, opacity: 0.45, scale: 0.96 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: card,
            start: 'top 94%',
            end: 'top 62%',
            scrub: true,
          },
        }
      );
    });
  });

  // Footer Parallax Veil & Stamp Orbit
  const footer = document.querySelector('[data-footer]');
  const stampRing = document.querySelector('.footer-stamp-ring');
  const footerCenter = document.querySelector('.footer-center-type');
  if (footerCenter && footer) {
    gsap.fromTo(
      footerCenter,
      { y: 32, scale: 0.94 },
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
  if (stampRing && footer) {
    gsap.fromTo(
      stampRing,
      { rotate: -36 },
      {
        rotate: 36,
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
