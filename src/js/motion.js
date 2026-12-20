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
    lerp: 0.1,
    smoothWheel: true,
    wheelMultiplier: 1,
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
        scrub: 0.5,
      },
    });

    if (nameCol) heroScrollTl.to(nameCol, { x: -48, y: -32, ease: 'none' }, 0);
    if (introCol) heroScrollTl.to(introCol, { x: 48, y: -42, ease: 'none' }, 0);
    if (portraitImgEl) heroScrollTl.to(portraitImgEl, { scale: 1.07, y: 24, ease: 'none' }, 0);
    if (watermark) heroScrollTl.to(watermark, { xPercent: -8, ease: 'none' }, 0);
  });

  function updateStageLighting(nx, ny, sourceTag = '120HZ') {
    if (heroStage) {
      const lightX = Math.max(12, Math.min(88, 50 + nx * 62));
      const lightY = Math.max(10, Math.min(72, 38 + ny * 46));
      const shadowX = -nx * 32;
      const shadowY = 16 - ny * 14;
      heroStage.style.setProperty('--light-x', `${lightX.toFixed(1)}%`);
      heroStage.style.setProperty('--light-y', `${lightY.toFixed(1)}%`);
      heroStage.style.setProperty('--shadow-x', `${shadowX.toFixed(1)}px`);
      heroStage.style.setProperty('--shadow-y', `${shadowY.toFixed(1)}px`);
    }
    if (coordsEl) {
      const sign = nx >= 0 ? '+' : '';
      coordsEl.textContent = `AXIS ${sign}${nx.toFixed(2)} // ${sourceTag}`;
    }
  }

  if (parallaxImg && window.matchMedia('(pointer: fine)').matches) {
    const imgX = gsap.quickTo(parallaxImg, 'x', { duration: 0.5, ease: 'power3.out' });
    const imgY = gsap.quickTo(parallaxImg, 'y', { duration: 0.5, ease: 'power3.out' });
    const markX = watermark ? gsap.quickTo(watermark, 'x', { duration: 0.7, ease: 'power3.out' }) : null;
    const markY = watermark ? gsap.quickTo(watermark, 'y', { duration: 0.7, ease: 'power3.out' }) : null;

    hero.addEventListener('pointermove', (e) => {
      const rect = hero.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      imgX(nx * 24);
      imgY(ny * 12);
      markX?.(-nx * 36);
      markY?.(-ny * 18);
      updateStageLighting(nx, ny, '120HZ');
    });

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
  const words = document.querySelectorAll('[data-scrub-words] .s-word');

  if (storySection && window.matchMedia('(pointer: fine)').matches) {
    let rect = storySection.getBoundingClientRect();
    const ro = new ResizeObserver(() => {
      rect = storySection.getBoundingClientRect();
    });
    ro.observe(storySection);

    let spotPending = false;
    let lastX = 50;
    let lastY = 45;
    storySection.addEventListener(
      'pointermove',
      (e) => {
        lastX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
        lastY = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
        if (spotPending) return;
        spotPending = true;
        requestAnimationFrame(() => {
          spotPending = false;
          storySection.style.setProperty('--spot-x', `${lastX.toFixed(1)}%`);
          storySection.style.setProperty('--spot-y', `${lastY.toFixed(1)}%`);
        });
      },
      { passive: true }
    );
  }

  if (words.length) {
    gsap.fromTo(
      words,
      { opacity: 0.16, y: 14 },
      {
        opacity: 1,
        y: 0,
        stagger: 0.075,
        ease: 'none',
        scrollTrigger: {
          trigger: '#story',
          start: 'top 78%',
          end: 'center 42%',
          scrub: 0.5,
        },
      }
    );
  }

  const pillars = document.querySelectorAll('#story .phil-pillar');
  if (pillars.length) {
    gsap.from(pillars, {
      y: 22,
      opacity: 0.15,
      duration: 0.65,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.philosophy-pillars-strip',
        start: 'top 86%',
        once: true,
      },
    });
  }
}

function initVelocityEffects() {
  // Infinite marquees run on compositor-only CSS @keyframes; velocity skew targets stay light.
  const band = document.querySelector('[data-marquee-band]');
  if (band) {
    band.addEventListener('pointerenter', () => band.classList.add('is-slow'));
    band.addEventListener('pointerleave', () => band.classList.remove('is-slow'));
  }
}

function initAboutMotion() {
  const aboutSection = document.querySelector('#about');
  const revealStage = document.querySelector('[data-about-reveal]');
  if (!aboutSection || !revealStage) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const deckCards = Array.from(aboutSection.querySelectorAll('.deck-card'));
  const dossierTag = aboutSection.querySelector('.about-dossier-header .mono-tag');
  const headingChars = Array.from(aboutSection.querySelectorAll('.about-editorial-heading .k-char'));
  const scrubWords = Array.from(aboutSection.querySelectorAll('.about-scrub-word'));
  const identityFoot = aboutSection.querySelector('.about-identity-foot');
  const deckCaption = aboutSection.querySelector('.deck-caption');
  const cleanQuote = aboutSection.querySelector('.about-clean-quote');
  const lensTabs = Array.from(aboutSection.querySelectorAll('.about-lens-tab'));
  const lensPanels = aboutSection.querySelector('.about-lens-panels');
  const datums = Array.from(aboutSection.querySelectorAll('.origin-datum'));

  // Left 4-Photo Deck entry cascade from Page 02 -> Page 03
  gsap.from(revealStage, {
    scale: prefersReduced ? 1 : 0.92,
    y: prefersReduced ? 0 : 48,
    duration: prefersReduced ? 0.2 : 0.95,
    ease: 'power3.out',
    clearProps: 'transform',
    scrollTrigger: {
      trigger: '#about',
      start: 'top 80%',
      once: true,
    },
  });

  if (!prefersReduced && deckCards.length) {
    gsap.from(deckCards, {
      x: (i) => (i % 2 === 0 ? -24 : 24),
      rotate: (i) => (i - 1.5) * 3,
      duration: 0.8,
      stagger: 0.07,
      ease: 'expo.out',
      clearProps: 'transform',
      scrollTrigger: {
        trigger: revealStage,
        start: 'top 82%',
        once: true,
      },
    });
  }

  // Left-side deck caption + identity text choreography
  if (deckCaption || identityFoot) {
    gsap.from([deckCaption, identityFoot].filter(Boolean), {
      y: prefersReduced ? 0 : 18,
      opacity: 0,
      duration: prefersReduced ? 0.2 : 0.65,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.deck-controls-bar',
        start: 'top 90%',
        once: true,
      },
    });
  }

  // About Header Tag + Kinetic 3D Character Cascade
  if (dossierTag) {
    gsap.from(dossierTag, {
      x: prefersReduced ? 0 : -18,
      opacity: 0,
      duration: prefersReduced ? 0.2 : 0.55,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.about-dossier-col',
        start: 'top 86%',
        once: true,
      },
    });
  }

  if (headingChars.length) {
    gsap.from(headingChars, {
      y: prefersReduced ? 0 : 38,
      rotationX: prefersReduced ? 0 : -45,
      rotate: prefersReduced ? 0 : 4,
      opacity: 0.14,
      duration: prefersReduced ? 0.25 : 0.78,
      stagger: 0.02,
      ease: 'expo.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.about-dossier-col',
        start: 'top 85%',
        once: true,
      },
    });
  }

  // Word-by-Word Prose Reveal + Accent Gold Key Word Lift (completes cleanly inside section view)
  if (scrubWords.length) {
    gsap.fromTo(
      scrubWords,
      { opacity: 0.16, y: prefersReduced ? 0 : 12 },
      {
        opacity: 1,
        y: 0,
        duration: prefersReduced ? 0.2 : 0.52,
        stagger: prefersReduced ? 0 : 0.014,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.about-clean-prose',
          start: 'top 92%',
          toggleActions: 'play none none reset',
        },
      }
    );
  }

  // Quote, Lens Tabs & Metrics cascade choreography
  if (cleanQuote) {
    gsap.from(cleanQuote, {
      x: prefersReduced ? 0 : -24,
      opacity: 0.14,
      duration: prefersReduced ? 0.2 : 0.72,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: cleanQuote,
        start: 'top 96%',
        toggleActions: 'play none none reset',
      },
    });
  }

  if (lensTabs.length) {
    gsap.from(lensTabs, {
      y: prefersReduced ? 0 : 16,
      opacity: 0.18,
      duration: 0.52,
      stagger: 0.07,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.about-lens-switcher',
        start: 'top 95%',
        once: true,
      },
    });
  }

  if (lensPanels) {
    gsap.from(lensPanels, {
      y: prefersReduced ? 0 : 12,
      opacity: 0.2,
      duration: 0.52,
      delay: 0.1,
      ease: 'power2.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.about-lens-switcher',
        start: 'top 95%',
        once: true,
      },
    });
  }

  if (datums.length) {
    gsap.from(datums, {
      y: prefersReduced ? 0 : 20,
      opacity: 0.18,
      duration: 0.54,
      stagger: 0.08,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.about-origin-strip',
        start: 'top 96%',
        once: true,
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
      { xPercent: idx % 2 === 0 ? -8 : 8 },
      {
        xPercent: idx % 2 === 0 ? 8 : -8,
        ease: 'none',
        scrollTrigger: {
          trigger: parent,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.6,
        },
      }
    );
  });

  if (!window.matchMedia('(pointer: fine)').matches) return;

  document.querySelectorAll('[data-paper-canvas]').forEach((sec) => {
    let rect = sec.getBoundingClientRect();
    const ro = new ResizeObserver(() => {
      rect = sec.getBoundingClientRect();
    });
    ro.observe(sec);

    let pending = false;
    let px = 50;
    let py = 35;
    sec.addEventListener(
      'pointermove',
      (e) => {
        px = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
        py = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
        if (pending) return;
        pending = true;
        requestAnimationFrame(() => {
          pending = false;
          sec.style.setProperty('--paper-x', `${px.toFixed(1)}%`);
          sec.style.setProperty('--paper-y', `${py.toFixed(1)}%`);
        });
      },
      { passive: true }
    );
  });

  const quoteCard = document.querySelector('[data-quote-spotlight]');
  if (quoteCard) {
    let qRect = quoteCard.getBoundingClientRect();
    const qRo = new ResizeObserver(() => {
      qRect = quoteCard.getBoundingClientRect();
    });
    qRo.observe(quoteCard);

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
  if (document.querySelector('.phil-pillar')) {
    gsap.from('.phil-pillar', {
      y: 18,
      duration: 0.5,
      stagger: 0.08,
      ease: 'power3.out',
      clearProps: 'transform',
      scrollTrigger: {
        trigger: '.philosophy-pillars-strip',
        start: 'top 88%',
        once: true,
      },
    });
  }

  if (document.querySelector('.cap-track-row')) {
    gsap.from('.cap-track-row', {
      x: -20,
      duration: 0.55,
      stagger: 0.08,
      ease: 'power3.out',
      clearProps: 'transform',
      scrollTrigger: {
        trigger: '.cap-tracks-col',
        start: 'top 86%',
        once: true,
      },
    });
  }

  if (document.querySelector('.vault-row')) {
    gsap.from('.vault-row', {
      y: 22,
      duration: 0.52,
      stagger: 0.065,
      ease: 'power3.out',
      clearProps: 'transform',
      scrollTrigger: {
        trigger: '.work-index-col',
        start: 'top 86%',
        once: true,
      },
    });
  }

  if (document.querySelector('.skills-bento-card')) {
    gsap.from('.skills-bento-card', {
      y: 24,
      duration: 0.52,
      stagger: 0.06,
      ease: 'power3.out',
      clearProps: 'transform',
      scrollTrigger: {
        trigger: '.skills-bento-grid',
        start: 'top 86%',
        once: true,
      },
    });
  }

  if (document.querySelector('.approach-tab')) {
    gsap.from('.approach-tab', {
      y: 16,
      duration: 0.48,
      stagger: 0.06,
      ease: 'power3.out',
      clearProps: 'transform',
      scrollTrigger: {
        trigger: '.approach-runway-tabs',
        start: 'top 88%',
        once: true,
      },
    });
  }
}

function initFooterMotion() {
  const footer = document.querySelector('[data-footer]');
  const footerWord = document.querySelector('[data-footer-word]');
  if (!footer || !footerWord) return;

  gsap.from(footer, {
    y: 38,
    duration: 0.75,
    ease: 'power3.out',
    clearProps: 'transform',
    scrollTrigger: {
      trigger: footer,
      start: 'top 92%',
      once: true,
    },
  });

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
