import gsap from 'gsap';
import { sfx } from './sfx.js';

/**
 * Splits headings (`[data-split-chars]`) cleanly, prepares `[data-scrub-words]`
 * for Page 2 -> Page 3 scroll reveal, powers the Hero Proximity Optical Wave,
 * wires the About Split-Roll Proof Lens, and configures CSS rolling links.
 */
export function initTextSplits() {
  document.querySelectorAll('[data-split-chars]').forEach((el) => {
    const raw = el.textContent || '';
    el.textContent = '';

    const frag = document.createDocumentFragment();
    const tokens = raw.split(/(\s+)/);

    tokens.forEach((token) => {
      if (!token) return;
      if (/^\s+$/.test(token)) {
        frag.appendChild(document.createTextNode(' '));
        return;
      }

      const wordWrap = document.createElement('span');
      wordWrap.className = 'k-word';
      wordWrap.setAttribute('aria-hidden', 'true');

      for (const ch of token) {
        const span = document.createElement('span');
        span.className = 'k-char';
        span.dataset.char = ch;
        span.textContent = ch;
        wordWrap.appendChild(span);
      }

      frag.appendChild(wordWrap);
    });

    el.appendChild(frag);
  });

  // Split storytelling manifesto paragraph while preserving `.accent-word` & `[data-pixel-origin]`
  document.querySelectorAll('[data-scrub-words]').forEach((container) => {
    const nodes = Array.from(container.childNodes);
    const frag = document.createDocumentFragment();

    nodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        appendWordSpans(frag, node.textContent || '', false, false);
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const isAccent = node.classList.contains('accent-word');
        const isOrigin = node.hasAttribute('data-pixel-origin');
        appendWordSpans(frag, node.textContent || '', isAccent, isOrigin);
      }
    });

    container.textContent = '';
    container.appendChild(frag);
  });

  // Setup rolling text clones for `[data-roll-link]` and `.about-focus-term`
  document.querySelectorAll('[data-roll-link] > span').forEach((span) => {
    span.dataset.rollClone = span.textContent || '';
  });

  document.querySelectorAll('.about-focus-term > span').forEach((span) => {
    span.dataset.termClone = span.textContent || '';
  });

  // Split About editorial prose words cleanly so scrolling from Page 02 into About reveals word-by-word
  document.querySelectorAll('.about-lead-line, .about-sub-line').forEach((para) => {
    const nodes = Array.from(para.childNodes);
    const frag = document.createDocumentFragment();

    nodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        appendAboutWordSpans(frag, node.textContent || '', false);
      } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName === 'STRONG') {
        const strongWrap = document.createElement('strong');
        appendAboutWordSpans(strongWrap, node.textContent || '', true);
        frag.appendChild(strongWrap);
      } else {
        frag.appendChild(node.cloneNode(true));
      }
    });

    para.textContent = '';
    para.appendChild(frag);
  });

  initCharWaveHover();
  initHeroKineticType();
  initAboutTermsLens();
}

function appendWordSpans(fragment, text, isAccent, isOrigin) {
  const parts = text.split(/(\s+)/);
  const originGroup = isOrigin ? document.createElement('span') : null;
  if (originGroup) {
    originGroup.setAttribute('data-pixel-origin', '');
    originGroup.className = 'pixel-origin-phrase';
  }

  const targetContainer = originGroup || fragment;

  parts.forEach((part) => {
    if (!part) return;
    if (/^\s+$/.test(part)) {
      targetContainer.appendChild(document.createTextNode(' '));
    } else {
      const span = document.createElement('span');
      span.className = isAccent ? 's-word accent-word' : 's-word';
      span.setAttribute('aria-hidden', 'true');
      span.textContent = part;
      targetContainer.appendChild(span);
    }
  });

  if (originGroup) {
    fragment.appendChild(originGroup);
  }
}

function appendAboutWordSpans(container, text, isStrong) {
  const parts = text.split(/(\s+)/);
  parts.forEach((part) => {
    if (!part) return;
    if (/^\s+$/.test(part)) {
      container.appendChild(document.createTextNode(' '));
    } else {
      const span = document.createElement('span');
      span.className = isStrong ? 'about-scrub-word is-key' : 'about-scrub-word';
      span.textContent = part;
      container.appendChild(span);
    }
  });
}

function initCharWaveHover() {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  document.querySelectorAll('[data-hover-chars]').forEach((heading) => {
    const chars = Array.from(heading.querySelectorAll('.k-char'));
    chars.forEach((charEl, idx) => {
      charEl.addEventListener('pointerenter', () => {
        sfx.playHover();
        const prev = chars[idx - 1];
        const next = chars[idx + 1];
        if (prev) gsap.to(prev, { y: -5, duration: 0.22, ease: 'power2.out', overwrite: 'auto' });
        if (next) gsap.to(next, { y: -5, duration: 0.22, ease: 'power2.out', overwrite: 'auto' });
      });

      charEl.addEventListener('pointerleave', () => {
        const prev = chars[idx - 1];
        const next = chars[idx + 1];
        if (prev) gsap.to(prev, { y: 0, duration: 0.36, ease: 'power2.out', overwrite: 'auto' });
        if (next) gsap.to(next, { y: 0, duration: 0.36, ease: 'power2.out', overwrite: 'auto' });
      });
    });
  });
}

/**
 * Unique Hero Kinetic Optical Accordion & Chromatic Extrusion Wave:
 * Smooth single-rAF distance calculation across PARTHIV Patel characters for both
 * mouse hover and mobile finger-drag/tap interactions.
 */
function initHeroKineticType() {
  const heroTitle = document.querySelector('[data-hero-kinetic]');
  if (!heroTitle) return;

  const chars = Array.from(heroTitle.querySelectorAll('.k-char'));
  if (!chars.length) return;

  let centers = [];
  let ptrX = 0;
  let ptrY = 0;
  let pending = false;
  let isOver = false;
  let resetTimer = null;

  function cacheCenters() {
    centers = chars.map((el) => {
      const r = el.getBoundingClientRect();
      return { cx: r.left + r.width * 0.5, cy: r.top + r.height * 0.5 };
    });
  }

  function clearHeroGlyphs() {
    isOver = false;
    pending = false;
    heroTitle.classList.remove('is-waving');
    chars.forEach((c) => {
      c.style.transform = '';
      c.classList.remove('is-lit');
    });
  }

  function updateHeroGlyphs() {
    pending = false;
    if (!isOver) return;
    if (!centers.length) cacheCenters();

    const radius = 210;
    for (let i = 0; i < chars.length; i++) {
      const { cx, cy } = centers[i];
      const d = Math.hypot(ptrX - cx, ptrY - cy);
      const f = Math.max(0, 1 - d / radius);

      if (f > 0.01) {
        const ty = -f * 14;
        const scY = 1 + f * 0.19;
        const skX = -f * 7;
        chars[i].style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scaleY(${scY.toFixed(3)}) skewX(${skX.toFixed(1)}deg)`;
        chars[i].classList.toggle('is-lit', f > 0.45);
      } else {
        chars[i].style.transform = '';
        chars[i].classList.remove('is-lit');
      }
    }
  }

  function scheduleGlyphWave(x, y) {
    clearTimeout(resetTimer);
    if (!isOver) cacheCenters();
    heroTitle.classList.add('is-waving');
    ptrX = x;
    ptrY = y;
    isOver = true;
    if (pending) return;
    pending = true;
    requestAnimationFrame(updateHeroGlyphs);
  }

  window.addEventListener('resize', () => {
    centers = [];
  }, { passive: true });
  window.addEventListener('scroll', () => {
    centers = [];
  }, { passive: true });

  heroTitle.addEventListener('click', () => {
    sfx.playChord();
    gsap.fromTo(
      chars,
      { y: -18, scaleY: 1.24, skewX: -8 },
      { y: 0, scaleY: 1, skewX: 0, duration: 0.65, stagger: 0.03, ease: 'elastic.out(1, 0.45)', clearProps: 'transform' }
    );
  });

  heroTitle.addEventListener('pointerenter', cacheCenters, { passive: true });

  heroTitle.addEventListener(
    'pointerdown',
    (e) => {
      scheduleGlyphWave(e.clientX, e.clientY);
    },
    { passive: true }
  );

  heroTitle.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch' && e.buttons === 0) return;
      scheduleGlyphWave(e.clientX, e.clientY);
    },
    { passive: true }
  );

  heroTitle.addEventListener('pointerup', () => {
    resetTimer = setTimeout(clearHeroGlyphs, 260);
  });
  heroTitle.addEventListener('pointercancel', clearHeroGlyphs);
  heroTitle.addEventListener('pointerleave', clearHeroGlyphs);

  // Mobile/desktop flip pill interaction for .hero-flip-term
  document.querySelectorAll('.hero-flip-term').forEach((term) => {
    term.addEventListener('click', () => {
      sfx.playHover();
      term.classList.toggle('is-flipped');
    });
  });
}

function initAboutTermsLens() {
  const proofEl = document.querySelector('[data-about-proof]');
  const terms = Array.from(document.querySelectorAll('.about-focus-term'));
  if (!terms.length) return;

  terms.forEach((term) => {
    const activate = () => {
      terms.forEach((t) => t.classList.remove('is-term-active'));
      term.classList.add('is-term-active');
      sfx.playHover();
      if (proofEl) {
        proofEl.textContent = term.dataset.proof || '';
      }
    };
    term.addEventListener('pointerenter', activate);
    term.addEventListener('focus', activate);
    term.addEventListener('click', () => {
      sfx.playTick(640);
      activate();
    });
  });
}
