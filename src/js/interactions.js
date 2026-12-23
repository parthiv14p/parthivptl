import gsap from 'gsap';
import { PROJECTS } from './projects-data.js';
import { sfx } from './sfx.js';
import { getLenis } from './motion.js';

let supportsDisplayTransition;

export function initInteractions() {
  initCustomCursor();
  initHeroXrayLens();
  initCardSheenAndMicro();
  initMagneticElements();
  initRoleFlipper();
  initHeroCopyAction();
  initPhilosophyLens();
  initStudioControlsAndCommandDeck();
  initAboutDimensionDeck();
  initAboutTabs();
  initCapabilityQuad();
  initCapabilityAiSandbox();
  initStackMatrix();
  initWorkFiltersAndPreview();
  initProjectDialog();
  initApproachInteractiveConduit();
  initKineticLab();
  initContactSection();
  initFooterCrazyDeck();
}

function initCustomCursor() {
  const cursor = document.querySelector('[data-cursor]');
  const orb = document.querySelector('[data-cursor-orb]');
  const label = document.querySelector('[data-cursor-label]');
  if (!cursor || !orb || !label) return;
  if (!window.matchMedia('(pointer: fine)').matches) return;

  const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  gsap.set(orb, { xPercent: -50, yPercent: -50, x: -120, y: -120 });
  gsap.set(cursor, { x: -120, y: -120 });

  const xOrb = gsap.quickTo(orb, 'x', { duration: 0.15, ease: 'power3.out' });
  const yOrb = gsap.quickTo(orb, 'y', { duration: 0.15, ease: 'power3.out' });
  const rotOrb = gsap.quickTo(orb, 'rotation', { duration: 0.12, ease: 'power2.out' });
  const sxOrb = gsap.quickTo(orb, 'scaleX', { duration: 0.14, ease: 'power2.out' });
  const syOrb = gsap.quickTo(orb, 'scaleY', { duration: 0.14, ease: 'power2.out' });
  const xCursor = gsap.quickTo(cursor, 'x', { duration: 0.045, ease: 'power2.out' });
  const yCursor = gsap.quickTo(cursor, 'y', { duration: 0.045, ease: 'power2.out' });

  let prevX = null;
  let prevY = null;
  let hasMovedOnce = false;
  let stretchResetTimer = null;

  function updateCursorTone(target) {
    const themeHost = target?.closest?.('[data-section-theme], footer');
    const tone = themeHost?.getAttribute('data-section-theme') || 'dark';
    cursor.dataset.tone = tone;
  }

  function hideCursor() {
    cursor.classList.remove('is-visible');
    orb.classList.remove('is-visible');
  }

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch' || window.innerWidth < 832) {
        hideCursor();
        document.documentElement.classList.remove('has-custom-cursor');
        return;
      }

      if (e.target?.closest?.('input, textarea, select')) {
        hideCursor();
        return;
      }

      document.documentElement.classList.add('has-custom-cursor');

      if (!hasMovedOnce) {
        hasMovedOnce = true;
        gsap.set(orb, { xPercent: -50, yPercent: -50, x: e.clientX, y: e.clientY, rotation: 0, scaleX: 1, scaleY: 1 });
        gsap.set(cursor, { x: e.clientX, y: e.clientY });
        prevX = e.clientX;
        prevY = e.clientY;
      }

      cursor.classList.add('is-visible');
      orb.classList.add('is-visible');

      if (isXrayLocked && !e.target?.closest?.('[data-hero-portrait-frame]')) {
        isXrayLocked = false;
        cursor.classList.remove('is-xray-hover');
        orb.classList.remove('is-hidden-for-xray');
        if (label.textContent === 'LIVE X-RAY') label.textContent = '';
      }

      xCursor(e.clientX);
      yCursor(e.clientY);
      xOrb(e.clientX);
      yOrb(e.clientY);
      updateCursorTone(e.target);

      // Dynamic velocity stretch on #C3 Difference Invert Orb (GSAP-composed, zero translate clobber)
      if (
        !prefersReduced() &&
        !cursor.classList.contains('is-active') &&
        !cursor.classList.contains('is-xray-hover')
      ) {
        const dx = e.clientX - (prevX ?? e.clientX);
        const dy = e.clientY - (prevY ?? e.clientY);
        const speed = Math.min(34, Math.hypot(dx, dy));
        if (speed > 2.5) {
          const sx = 1 + speed * 0.014;
          const sy = Math.max(0.74, 1 - speed * 0.008);
          const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
          rotOrb(angle);
          sxOrb(sx);
          syOrb(sy);
          clearTimeout(stretchResetTimer);
          stretchResetTimer = setTimeout(() => {
            sxOrb(1);
            syOrb(1);
          }, 95);
        }
      } else {
        sxOrb(1);
        syOrb(1);
      }

      prevX = e.clientX;
      prevY = e.clientY;
    },
    { passive: true }
  );

  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || window.innerWidth < 832 || prefersReduced()) return;
    updateCursorTone(e.target);
    cursor.classList.add('is-pressed');
    orb.classList.add('is-pressed');
    setTimeout(() => {
      cursor.classList.remove('is-pressed');
      orb.classList.remove('is-pressed');
    }, 170);

    const ripple = document.createElement('span');
    ripple.className = 'cursor-click-ripple';
    ripple.dataset.tone = cursor.dataset.tone || 'dark';
    ripple.style.left = `${e.clientX}px`;
    ripple.style.top = `${e.clientY}px`;
    document.body.appendChild(ripple);
    setTimeout(() => ripple.remove(), 520);
  });

  document.addEventListener('pointerleave', hideCursor);

  let isXrayLocked = false;
  window.addEventListener('parthiv:xray-state', (e) => {
    const active = Boolean(e.detail?.active);
    if (active === isXrayLocked) return;
    isXrayLocked = active;
    if (active) {
      cursor.classList.remove('is-active', 'is-link', 'is-text');
      orb.classList.remove('is-text', 'is-active');
      cursor.classList.add('is-xray-hover');
      orb.classList.add('is-hidden-for-xray');
      label.textContent = 'LIVE X-RAY';
    } else {
      cursor.classList.remove('is-xray-hover');
      orb.classList.remove('is-hidden-for-xray');
      if (label.textContent === 'LIVE X-RAY') label.textContent = '';
    }
  });

  document.querySelectorAll('[data-cursor-text]').forEach((el) => {
    el.addEventListener('pointerenter', () => {
      label.textContent = el.getAttribute('data-cursor-text') || '';
      cursor.classList.add('is-active');
      orb.classList.add('is-active');
    });
    el.addEventListener('pointerleave', () => {
      cursor.classList.remove('is-active');
      orb.classList.remove('is-active');
      label.textContent = '';
    });
  });

  document.querySelectorAll('a, button').forEach((el) => {
    if (el.hasAttribute('data-cursor-text')) return;
    el.addEventListener('pointerenter', () => {
      cursor.classList.add('is-link');
      orb.classList.add('is-link');
      if (!el.closest('nav') && el.tagName === 'A') {
        const isExternal = el.getAttribute('target') === '_blank';
        label.textContent = isExternal ? 'OPEN ↗' : 'GO →';
      }
    });
    el.addEventListener('pointerleave', () => {
      cursor.classList.remove('is-link');
      orb.classList.remove('is-link');
      if (!cursor.classList.contains('is-active') && !cursor.classList.contains('is-xray-hover')) {
        label.textContent = '';
      }
    });
  });

  document.querySelectorAll('h1, h2, .manifesto-text, .about-editorial-heading, .footer-center-type, .marquee-band').forEach((el) => {
    el.addEventListener('pointerenter', () => {
      if (!cursor.classList.contains('is-active') && !cursor.classList.contains('is-xray-hover')) {
        orb.classList.add('is-text');
        cursor.classList.add('is-text');
      }
    });
    el.addEventListener('pointerleave', () => {
      orb.classList.remove('is-text');
      cursor.classList.remove('is-text');
    });
  });
}

function initHeroXrayLens() {
  const frame = document.querySelector('[data-hero-portrait-frame]');
  const portraitImg = frame?.querySelector('.hero-portrait-img');
  const clip = document.querySelector('[data-hero-xray-clip]');
  const ring = document.querySelector('[data-hero-xray-ring]');
  if (!frame || !clip || !ring) return;

  const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Build tiny cached 114x102 silhouette alpha map so X-Ray triggers strictly on
  // Parthiv's portrait pixels (with generous edge margin), never in empty yellow backdrop.
  const MAP_W = 114;
  const MAP_H = 102;
  let alphaMap = null;

  function buildAlphaMap() {
    if (alphaMap || !portraitImg || !portraitImg.naturalWidth) return;
    try {
      const c = document.createElement('canvas');
      c.width = MAP_W;
      c.height = MAP_H;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(portraitImg, 0, 0, MAP_W, MAP_H);
      const data = ctx.getImageData(0, 0, MAP_W, MAP_H).data;
      const raw = new Uint8Array(MAP_W * MAP_H);
      for (let i = 0; i < raw.length; i++) {
        raw[i] = data[i * 4 + 3] > 20 ? 1 : 0;
      }
      // Dilate slightly (~2.5 cells ≈ 16px) for effortless hair/shoulder edge response
      const dilated = new Uint8Array(raw.length);
      for (let y = 0; y < MAP_H; y++) {
        for (let x = 0; x < MAP_W; x++) {
          let hit = 0;
          for (let dy = -2; dy <= 2 && !hit; dy++) {
            const ny = y + dy;
            if (ny < 0 || ny >= MAP_H) continue;
            for (let dx = -2; dx <= 2; dx++) {
              const nx = x + dx;
              if (nx >= 0 && nx < MAP_W && raw[ny * MAP_W + nx]) {
                hit = 1;
                break;
              }
            }
          }
          dilated[y * MAP_W + x] = hit;
        }
      }
      alphaMap = dilated;
    } catch {
      alphaMap = null;
    }
  }

  if (portraitImg) {
    if (portraitImg.complete) buildAlphaMap();
    else portraitImg.addEventListener('load', buildAlphaMap, { once: true });
  }

  function isOnSilhouette(nx, ny) {
    if (!alphaMap) return nx >= 0.22 && nx <= 0.8 && ny >= 0.14;
    const mx = Math.max(0, Math.min(MAP_W - 1, Math.round(nx * (MAP_W - 1))));
    const my = Math.max(0, Math.min(MAP_H - 1, Math.round(ny * (MAP_H - 1))));
    return alphaMap[my * MAP_W + mx] === 1;
  }

  function emitXrayState(active) {
    window.dispatchEvent(new CustomEvent('parthiv:xray-state', { detail: { active } }));
  }

  let frameRect = frame.getBoundingClientRect();
  const frameRo = new ResizeObserver(() => {
    frameRect = frame.getBoundingClientRect();
  });
  frameRo.observe(frame);

  let curX = 0.5;
  let curY = 0.38;
  let smoothX = 0.5;
  let smoothY = 0.38;
  let targetR = 0;
  let curR = 0;
  let targetOp = 0;
  let curOp = 0;
  let rafId = null;
  let pulseTimer = null;

  function applyVars(rect) {
    const px = smoothX * rect.width;
    const py = smoothY * rect.height;
    clip.style.setProperty('--xray-x', `${px.toFixed(1)}px`);
    clip.style.setProperty('--xray-y', `${py.toFixed(1)}px`);
    clip.style.setProperty('--xray-r', `${curR.toFixed(1)}px`);

    ring.style.setProperty('--xray-x', `${px.toFixed(1)}px`);
    ring.style.setProperty('--xray-y', `${py.toFixed(1)}px`);
    ring.style.setProperty('--xray-r', `${curR.toFixed(1)}px`);
    ring.style.setProperty('--xray-op', curOp.toFixed(3));
  }

  function step() {
    rafId = null;
    if (!frameRect.width || !frameRect.height) frameRect = frame.getBoundingClientRect();
    if (!frameRect.width || !frameRect.height) return;

    const ease = prefersReduced() ? 0.38 : 0.22;
    smoothX += (curX - smoothX) * ease;
    smoothY += (curY - smoothY) * ease;
    curR += (targetR - curR) * (prefersReduced() ? 0.35 : 0.2);
    curOp += (targetOp - curOp) * (prefersReduced() ? 0.35 : 0.22);

    applyVars(frameRect);

    const moving =
      Math.abs(curX - smoothX) > 0.002 ||
      Math.abs(curY - smoothY) > 0.002 ||
      Math.abs(targetR - curR) > 0.4 ||
      Math.abs(targetOp - curOp) > 0.015;

    if (moving || curOp > 0.01) {
      rafId = requestAnimationFrame(step);
    }
  }

  function startLoop() {
    if (!rafId) rafId = requestAnimationFrame(step);
  }

  function pointerToNorm(e) {
    frameRect = frame.getBoundingClientRect();
    if (!frameRect.width || !frameRect.height) return { nx: 0.5, ny: 0.38 };
    return {
      nx: Math.max(0, Math.min(1, (e.clientX - frameRect.left) / frameRect.width)),
      ny: Math.max(0, Math.min(1, (e.clientY - frameRect.top) / frameRect.height)),
    };
  }

  frame.addEventListener(
    'pointerenter',
    (e) => {
      if (e.pointerType === 'touch') return;
      frameRect = frame.getBoundingClientRect();
      clearTimeout(pulseTimer);
      const { nx, ny } = pointerToNorm(e);
      curX = nx;
      curY = ny;
      smoothX = nx;
      smoothY = ny;
      if (isOnSilhouette(nx, ny)) {
        emitXrayState(true);
        targetR = Math.min(90, Math.max(64, frameRect.width * 0.15));
        targetOp = 1;
      } else {
        emitXrayState(false);
        targetR = 0;
        targetOp = 0;
      }
      startLoop();
    },
    { passive: true }
  );

  frame.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      clearTimeout(pulseTimer);
      const { nx, ny } = pointerToNorm(e);
      curX = nx;
      curY = ny;
      if (isOnSilhouette(nx, ny)) {
        emitXrayState(true);
        targetR = Math.min(90, Math.max(64, frameRect.width * 0.15));
        targetOp = 1;
      } else {
        emitXrayState(false);
        targetR = 0;
        targetOp = 0;
      }
      startLoop();
    },
    { passive: true }
  );

  frame.addEventListener('pointerleave', () => {
    clearTimeout(pulseTimer);
    emitXrayState(false);
    targetR = 0;
    targetOp = 0;
    startLoop();
  });

  // Clicking on desktop or tapping on mobile runs a circular X-Ray pulse focused over Parthiv
  frame.addEventListener('click', (e) => {
    clearTimeout(pulseTimer);
    frameRect = frame.getBoundingClientRect();
    if (!frameRect.width || !frameRect.height) return;
    const raw = pointerToNorm(e);
    const onBody = isOnSilhouette(raw.nx, raw.ny);
    const targetPt = onBody ? raw : { nx: 0.5, ny: 0.42 };
    const burstR = Math.min(144, Math.min(frameRect.width, frameRect.height) * 0.42);
    const minXRatio = (burstR + 6) / frameRect.width;
    const minYRatio = (burstR + 6) / frameRect.height;
    curX = Math.max(minXRatio, Math.min(1 - minXRatio, targetPt.nx));
    curY = Math.max(minYRatio, Math.min(1 - minYRatio, targetPt.ny));
    smoothX = curX;
    smoothY = curY;
    sfx.playXRay(true);
    targetR = burstR;
    targetOp = 1;
    startLoop();
    pulseTimer = setTimeout(() => {
      const keepHover = e.pointerType === 'mouse' && frame.matches(':hover') && isOnSilhouette(curX, curY);
      emitXrayState(keepHover);
      targetR = keepHover ? Math.min(90, Math.max(64, frameRect.width * 0.15)) : 0;
      targetOp = keepHover ? 1 : 0;
      startLoop();
    }, 950);
  });
}

function initCardSheenAndMicro() {
  if (!window.matchMedia('(pointer: fine)').matches) return;

  document
    .querySelectorAll('.phil-lens-card, .work-live-stage, .skills-bento-card, .approach-blueprint-stage, .kinetic-stage, .contact-form')
    .forEach((surface) => {
      surface.classList.add('has-interactive-sheen');
      let rect = surface.getBoundingClientRect();
      let pending = false;
      let sx = 50;
      let sy = 50;

      surface.addEventListener('pointerenter', () => {
        rect = surface.getBoundingClientRect();
      }, { passive: true });

      surface.addEventListener(
        'pointermove',
        (e) => {
          sx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
          sy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
          if (pending) return;
          pending = true;
          requestAnimationFrame(() => {
            pending = false;
            surface.style.setProperty('--sx', `${sx.toFixed(1)}%`);
            surface.style.setProperty('--sy', `${sy.toFixed(1)}%`);
          });
        },
        { passive: true }
      );
    });

  if (window.matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.work-live-stage, .approach-blueprint-stage').forEach((hostCard) => {
      const tiltTarget = hostCard.querySelector('.stage-mockup-frame, .blueprint-visual-pane');
      if (!tiltTarget) return;
      let sRect = hostCard.getBoundingClientRect();
      let tPending = false;
      let trx = 0;
      let tryVal = 0;
      hostCard.addEventListener('pointerenter', () => {
        sRect = hostCard.getBoundingClientRect();
      }, { passive: true });
      hostCard.addEventListener(
        'pointermove',
        (e) => {
          const nx = (e.clientX - sRect.left) / Math.max(1, sRect.width) - 0.5;
          const ny = (e.clientY - sRect.top) / Math.max(1, sRect.height) - 0.5;
          trx = -ny * 6;
          tryVal = nx * 7;
          if (tPending) return;
          tPending = true;
          requestAnimationFrame(() => {
            tPending = false;
            tiltTarget.style.transform = `perspective(1200px) rotateX(${trx.toFixed(2)}deg) rotateY(${tryVal.toFixed(2)}deg)`;
          });
        },
        { passive: true }
      );
      hostCard.addEventListener('pointerleave', () => {
        tiltTarget.style.transform = '';
      });
    });
  }
}

function initMagneticElements() {
  if (!window.matchMedia('(pointer: fine)').matches) return;

  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const rect = el.getBoundingClientRect();
      const dx = (e.clientX - rect.left - rect.width / 2) * 0.24;
      const dy = (e.clientY - rect.top - rect.height / 2) * 0.24;
      gsap.to(el, { x: dx, y: dy, duration: 0.3, ease: 'power2.out', overwrite: 'auto' });
    });

    el.addEventListener('pointerleave', () => {
      gsap.to(el, { x: 0, y: 0, duration: 0.45, ease: 'elastic.out(1, 0.45)', overwrite: 'auto' });
    });
  });
}

function legacyCopyText(text) {
  const prev = document.activeElement;
  const field = Object.assign(document.createElement('textarea'), { value: text });
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } finally {
    field.remove();
    prev?.focus({ preventScroll: true });
  }
}

function initHeroCopyAction() {
  const btn = document.querySelector('[data-hero-copy]');
  const statusEl = document.querySelector('[data-hero-copy-status]');
  if (!btn || !statusEl) return;

  let timer = null;
  let lastMessage = '';

  const report = (ok) => {
    clearTimeout(timer);
    btn.removeAttribute('data-copied');
    btn.removeAttribute('data-failed');
    let msg = ok ? 'Copied' : 'Copy failed';
    if (msg === lastMessage) msg += '\u00A0';
    lastMessage = msg;
    statusEl.textContent = '';
    void btn.offsetWidth;
    btn.setAttribute(ok ? 'data-copied' : 'data-failed', '');
    requestAnimationFrame(() => {
      statusEl.textContent = msg;
    });
    timer = setTimeout(() => {
      btn.removeAttribute('data-copied');
      btn.removeAttribute('data-failed');
      statusEl.textContent = '';
    }, 2200);
  };

  btn.addEventListener('click', async () => {
    const email = btn.getAttribute('data-hero-copy') || 'parthivp1403@gmail.com';
    try {
      await navigator.clipboard.writeText(email);
      sfx.playChord();
      report(true);
    } catch {
      if (legacyCopyText(email)) {
        sfx.playChord();
        report(true);
      } else {
        report(false);
      }
    }
  });
}

function initRoleFlipper() {
  const btn = document.querySelector('[data-role-flipper]');
  const textEl = document.querySelector('[data-role-text]');
  if (!btn || !textEl) return;

  const roles = [
    'CREATIVE DEVELOPER · BUILDER',
    '3D & INTERACTIVE WEB',
    'AI APPS & AUTOMATION',
  ];
  const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/&·';
  let idx = 0;
  let scrambleTimer = null;

  const decodeTo = (target) => {
    clearInterval(scrambleTimer);
    let step = 0;
    const len = target.length;
    scrambleTimer = setInterval(() => {
      step += 2.2;
      let out = '';
      for (let i = 0; i < len; i++) {
        if (target[i] === ' ') out += ' ';
        else if (i < step) out += target[i];
        else out += charset[(i + Math.floor(step * 3)) % charset.length];
      }
      textEl.textContent = out;
      if (step >= len) {
        clearInterval(scrambleTimer);
        textEl.textContent = target;
      }
    }, 24);
  };

  btn.addEventListener('click', () => {
    sfx.playTick(540);
    idx = (idx + 1) % roles.length;
    decodeTo(roles[idx]);
  });

  setInterval(() => {
    if (!document.hidden) {
      idx = (idx + 1) % roles.length;
      decodeTo(roles[idx]);
    }
  }, 4600);
}

function initStudioControlsAndCommandDeck() {
  const sfxBtn = document.querySelector('[data-sfx-toggle]');
  const bpBtn = document.querySelector('[data-blueprint-toggle]');
  const cmdDialog = document.getElementById('command-dialog');
  const cmdOpenBtn = document.querySelector('[data-cmd-open]');
  const cmdCloseBtn = cmdDialog?.querySelector('[data-cmd-close]');
  const cmdSearch = cmdDialog?.querySelector('[data-cmd-search]');
  const cmdItems = cmdDialog ? Array.from(cmdDialog.querySelectorAll('[data-cmd-action]')) : [];

  const sfxLabelEl = sfxBtn?.querySelector('[data-sfx-label]');
  const bpLabelEl = bpBtn?.querySelector('[data-blueprint-label]');

  function setSfxState(enabled) {
    if (!sfxBtn) return;
    const nextText = enabled ? 'SFX · ON' : 'SFX · OFF';
    if (sfxLabelEl) sfxLabelEl.textContent = nextText;
    else sfxBtn.textContent = nextText;
    sfxBtn.setAttribute('aria-pressed', String(enabled));
    sfxBtn.classList.toggle('is-active', enabled);
  }

  setSfxState(sfx.isEnabled());

  function toggleSfx() {
    const enabled = sfx.toggle();
    setSfxState(enabled);
  }

  const xrayStatusEl = document.querySelector('[data-xray-status]');
  let lastXrayStatusMsg = '';

  function toggleBlueprint() {
    const active = document.documentElement.classList.toggle('is-blueprint');
    sfx.playXRay(active);
    if (bpBtn) {
      const nextText = active ? 'X-RAY · ON' : 'X-RAY';
      bpBtn.setAttribute('aria-pressed', String(active));
      bpBtn.classList.toggle('is-active', active);
      if (bpLabelEl) bpLabelEl.textContent = nextText;
      else bpBtn.textContent = nextText;
    }
    if (xrayStatusEl) {
      let msg = active ? 'X-Ray Skeleton view activated.' : 'X-Ray Skeleton view exited.';
      if (msg === lastXrayStatusMsg) msg += '\u00A0';
      lastXrayStatusMsg = msg;
      xrayStatusEl.textContent = msg;
    }
  }

  sfxBtn?.addEventListener('click', toggleSfx);
  bpBtn?.addEventListener('click', toggleBlueprint);

  // Subtle tactile hover + click audio across interactive elements
  document.addEventListener('click', (e) => {
    if (!sfx.isEnabled()) return;
    if (e.target.closest('button:not([data-sfx-toggle]), a')) {
      sfx.playTick(720);
    }
  });

  if (window.matchMedia('(pointer: fine)').matches) {
    document
      .querySelectorAll('.nav-link, .phil-tab, .cap-track-row, .vault-row-btn, .stage-open-btn, .stack-pill, .approach-tab, .bp-step-btn, .scope-chip, .cipher-link, .btn-primary, .btn-ghost')
      .forEach((el) => {
        el.addEventListener('pointerenter', () => {
          sfx.playHover();
        });
      });
  }

  if (cmdDialog) {
    const openCmd = () => {
      sfx.playTick(720);
      if (cmdSearch) cmdSearch.value = '';
      cmdItems.forEach((btn) => {
        const li = btn.closest('li');
        if (li) li.hidden = false;
      });
      cmdDialog.removeAttribute('data-closing');
      cmdDialog.showModal();
      requestAnimationFrame(() => cmdSearch?.focus());
    };

    cmdOpenBtn?.addEventListener('click', openCmd);
    cmdCloseBtn?.addEventListener('click', () => closeTopLayer(cmdDialog));

    cmdDialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      closeTopLayer(cmdDialog);
    });

    cmdDialog.addEventListener('click', (event) => {
      if (event.target === cmdDialog) closeTopLayer(cmdDialog);
    });

    cmdSearch?.addEventListener('input', () => {
      const q = cmdSearch.value.trim().toLowerCase();
      cmdItems.forEach((btn) => {
        const li = btn.closest('li');
        if (!li) return;
        const label = btn.textContent?.toLowerCase() || '';
        li.hidden = Boolean(q && !label.includes(q));
      });
    });

    cmdItems.forEach((btn) => {
      btn.addEventListener('click', async () => {
        const action = btn.dataset.cmdAction;
        await closeTopLayer(cmdDialog);

        if (action === 'jump') {
          const target = btn.dataset.target;
          const el = target ? document.querySelector(target) : null;
          if (el) {
            const lenis = getLenis();
            if (lenis) {
              lenis.scrollTo(el, { duration: 1.15 });
            } else {
              el.scrollIntoView({ behavior: 'smooth' });
            }
          }
        } else if (action === 'blueprint') {
          toggleBlueprint();
        } else if (action === 'sfx') {
          toggleSfx();
        } else if (action === 'resume') {
          window.open('/Parthiv-Patel-Resume.pdf', '_blank', 'noopener,noreferrer');
        } else if (action === 'copy') {
          try {
            await navigator.clipboard.writeText('parthivp1403@gmail.com');
          } catch {
            // Clipboard fallback
          }
          sfx.playChord();
          if (cmdOpenBtn) {
            const prev = cmdOpenBtn.textContent;
            cmdOpenBtn.textContent = 'COPIED';
            setTimeout(() => {
              cmdOpenBtn.textContent = prev || '⌘K';
            }, 1500);
          }
        }
      });
    });

    window.addEventListener('keydown', (e) => {
      const tag = e.target?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (cmdDialog.open) closeTopLayer(cmdDialog);
        else openCmd();
        return;
      }

      if (!isTyping && !cmdDialog.open && e.key.toLowerCase() === 'x') {
        toggleBlueprint();
      }
      if (!isTyping && !cmdDialog.open && e.key.toLowerCase() === 'm') {
        toggleSfx();
      }
      if (!isTyping && !cmdDialog.open && e.key.toLowerCase() === 'r') {
        window.open('/Parthiv-Patel-Resume.pdf', '_blank', 'noopener,noreferrer');
      }
    });
  }
}

/**
 * 3-Photo Circular Swipe Deck in About:
 * - Card 0: Original Stipple As It Is
 * - Card 1: Vibrant Cartoon Pop-Art Portrait
 * - Card 2: Cyber Hologram Blueprint Matrix (swiping past Card 2 loops cleanly back to Card 0!)
 */
const PROJECT_ART_SVGS = {
  udaan:
    '<rect x="24" y="18" width="192" height="84" rx="8" stroke="currentColor" stroke-width="1.4"/><path d="M40 44h110M40 62h76" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="184" cy="60" r="18" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 4"/><path d="M178 60l4 4 9-9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  kaviq:
    '<rect x="26" y="18" width="84" height="84" rx="10" stroke="currentColor" stroke-width="1.5"/><circle cx="166" cy="60" r="36" stroke="currentColor" stroke-width="1.5"/><path d="M46 80 L90 36 M146 60 H186" stroke="currentColor" stroke-width="1.8"/>',
  'dcode-institute':
    '<polygon points="120,16 176,46 176,94 120,112 64,94 64,46" stroke="currentColor" stroke-width="1.6"/><path d="M64 46 L120 72 L176 46 M120 72 V112" stroke="currentColor" stroke-width="1.4"/><circle cx="120" cy="60" r="46" stroke="currentColor" stroke-width="1.1" stroke-dasharray="4 5"/>',
  'kaviq-clinic':
    '<circle cx="48" cy="60" r="14" stroke="currentColor" stroke-width="1.6"/><circle cx="120" cy="36" r="12" stroke="currentColor" stroke-width="1.6"/><circle cx="120" cy="84" r="12" stroke="currentColor" stroke-width="1.6"/><circle cx="192" cy="60" r="16" stroke="currentColor" stroke-width="1.7"/><path d="M62 56 L108 38 M62 64 L108 82 M132 38 L176 54 M132 82 L176 66" stroke="currentColor" stroke-width="1.4" stroke-dasharray="4 4"/>',
  'personal-knowledge-ai':
    '<circle cx="120" cy="60" r="24" stroke="currentColor" stroke-width="1.7"/><circle cx="48" cy="34" r="9" stroke="currentColor" stroke-width="1.4"/><circle cx="48" cy="86" r="9" stroke="currentColor" stroke-width="1.4"/><circle cx="192" cy="34" r="9" stroke="currentColor" stroke-width="1.4"/><circle cx="192" cy="86" r="9" stroke="currentColor" stroke-width="1.4"/><path d="M57 38 L98 52 M57 82 L98 68 M183 38 L142 52 M183 82 L142 68" stroke="currentColor" stroke-width="1.3"/>',
};

function initAboutDimensionDeck() {
  const deckRoot = document.querySelector('[data-about-deck]');
  const stage = document.querySelector('[data-deck-stage]');
  const cards = Array.from(document.querySelectorAll('[data-deck-card]'));
  const pills = Array.from(document.querySelectorAll('[data-deck-pick]'));
  const labelEl = document.querySelector('[data-edition-label]');
  const captionEl = document.querySelector('[data-deck-caption]');
  const identityEl = document.querySelector('.about-identity-foot');
  const glareEl = stage.querySelector('.deck-glare');
  const prevBtn = document.querySelector('[data-deck-prev]');
  const nextBtn = document.querySelector('[data-deck-next]');

  if (!deckRoot || !stage || !cards.length) return;

  const total = cards.length;
  let activeIdx = 0;
  let prevIdx = null;
  let swipeStartX = null;
  let swipeStartY = null;
  let swipeConsumed = false;
  let pendingTilt = false;

  const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function applyStackLayout(direction = 1, animateFlip = false) {
    const activeCard = cards[activeIdx];
    const reduced = prefersReduced();

    cards.forEach((card, i) => {
      const offset = (i - activeIdx + total) % total;
      const isActive = offset === 0;
      const isOutgoing = animateFlip && prevIdx !== null && i === prevIdx && prevIdx !== activeIdx;
      card.classList.toggle('is-active', isActive);
      card.setAttribute('aria-hidden', String(!isActive));

      // Keep active card strictly on top; flat stacking context ensures zero Z-fighting
      card.style.zIndex = String(isActive ? total + 4 : isOutgoing ? total + 2 : total - offset);

      const tx = offset * 9;
      const ty = offset * 4.5;
      const rot = offset % 2 === 1 ? offset * 1.5 : -offset * 0.95;
      const sc = Math.max(0.86, 1 - offset * 0.034);

      gsap.killTweensOf(card);

      if (isActive) {
        if (reduced || !animateFlip) {
          gsap.set(card, { x: 0, y: 0, scale: 1, rotate: 0, rotationY: 0, rotationZ: 0, opacity: 1, transformPerspective: 1200 });
        } else {
          gsap.fromTo(
            card,
            {
              x: direction >= 0 ? 48 : -48,
              y: -12,
              scale: 0.88,
              rotationY: direction >= 0 ? 96 : -96,
              rotationZ: direction >= 0 ? 4.5 : -4.5,
              opacity: 1,
              transformPerspective: 1200,
            },
            {
              x: 0,
              y: 0,
              scale: 1,
              rotationY: 0,
              rotationZ: 0,
              rotate: 0,
              opacity: 1,
              transformPerspective: 1200,
              duration: 0.62,
              ease: 'expo.out',
            }
          );
        }
      } else if (isOutgoing && !reduced) {
        gsap.timeline()
          .to(card, {
            x: direction >= 0 ? -52 : 52,
            y: -8,
            scale: 0.9,
            rotationY: direction >= 0 ? -84 : 84,
            rotationZ: direction >= 0 ? -3.5 : 3.5,
            opacity: 1,
            transformPerspective: 1200,
            duration: 0.24,
            ease: 'power2.in',
            onComplete: () => {
              card.style.zIndex = String(total - offset);
            },
          })
          .to(card, {
            x: tx,
            y: ty,
            scale: sc,
            rotationY: 0,
            rotationZ: 0,
            rotate: rot,
            opacity: 1,
            transformPerspective: 1200,
            duration: 0.34,
            ease: 'power3.out',
          });
      } else {
        gsap.to(card, {
          x: tx,
          y: ty,
          scale: sc,
          rotationY: 0,
          rotationZ: 0,
          rotate: rot,
          opacity: 1,
          transformPerspective: 1200,
          duration: reduced ? 0.01 : 0.38,
          ease: 'power3.out',
        });
      }
    });

    if (animateFlip && glareEl && !reduced) {
      gsap.fromTo(
        glareEl,
        { opacity: 0.85, scale: 0.94 },
        { opacity: 0, scale: 1.03, duration: 0.55, ease: 'power2.out', overwrite: true }
      );
    }

    pills.forEach((pill, i) => {
      const selected = i === activeIdx;
      pill.classList.toggle('is-active', selected);
      pill.setAttribute('aria-pressed', String(selected));
    });

    if (labelEl && activeCard) {
      labelEl.textContent = activeCard.dataset.editionCode || '01 OF 04 // EDITION';
      if (animateFlip && !reduced) {
        gsap.fromTo(labelEl, { y: 8, opacity: 0.25 }, { y: 0, opacity: 1, duration: 0.36, ease: 'power3.out', overwrite: true });
      }
    }
    if (captionEl && activeCard) {
      captionEl.textContent = activeCard.dataset.editionNote || '';
      if (animateFlip && !reduced) {
        gsap.fromTo(captionEl, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.44, ease: 'power3.out', overwrite: true });
      }
    }
    if (identityEl && animateFlip && !reduced) {
      gsap.fromTo(identityEl, { y: 6, opacity: 0.55 }, { y: 0, opacity: 1, duration: 0.4, ease: 'power2.out', overwrite: true });
    }
  }

  function selectCard(nextIndex, playSound = true) {
    const normalized = ((nextIndex % total) + total) % total;
    if (normalized === activeIdx) return;
    const forwardDiff = (normalized - activeIdx + total) % total;
    const direction = forwardDiff <= Math.floor(total / 2) ? 1 : -1;
    prevIdx = activeIdx;
    activeIdx = normalized;
    if (playSound) sfx.playTick(540 + activeIdx * 45);
    applyStackLayout(direction, true);
  }

  applyStackLayout(1, false);

  // When About scrolls into viewport, visibly fan the 4 portrait cards outward then snap into stack
  window.addEventListener('parthiv:about-deck-fan', () => {
    if (prefersReduced()) return;
    cards.forEach((card, i) => {
      const offset = (i - activeIdx + total) % total;
      const tx = offset * 9;
      const ty = offset * 4.5;
      const rot = offset % 2 === 1 ? offset * 1.5 : -offset * 0.95;
      const sc = Math.max(0.86, 1 - offset * 0.034);
      const fanX = (i - 1.5) * 34;
      const fanRot = (i - 1.5) * 6;
      gsap.fromTo(
        card,
        {
          x: fanX,
          y: 22,
          rotate: fanRot,
          scale: Math.max(0.82, sc - 0.04),
          transformPerspective: 1200,
        },
        {
          x: offset === 0 ? 0 : tx,
          y: offset === 0 ? 0 : ty,
          rotate: offset === 0 ? 0 : rot,
          scale: offset === 0 ? 1 : sc,
          transformPerspective: 1200,
          duration: 0.85,
          delay: i * 0.055,
          ease: 'expo.out',
          overwrite: 'auto',
        }
      );
    });
  });

  prevBtn?.addEventListener('click', () => selectCard(activeIdx - 1));
  nextBtn?.addEventListener('click', () => selectCard(activeIdx + 1));

  pills.forEach((pill) => {
    const idx = Number(pill.dataset.deckPick || 0);
    pill.addEventListener('click', () => selectCard(idx));
  });

  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      selectCard(activeIdx + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      selectCard(activeIdx - 1);
    }
  });

  stage.addEventListener(
    'pointerdown',
    (e) => {
      swipeStartX = e.clientX;
      swipeStartY = e.clientY;
      swipeConsumed = false;
    },
    { passive: true }
  );

  stage.addEventListener(
    'pointerup',
    (e) => {
      if (swipeStartX === null) return;
      const dx = e.clientX - swipeStartX;
      const dy = e.clientY - (swipeStartY || e.clientY);
      swipeStartX = null;
      swipeStartY = null;
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
        swipeConsumed = true;
        selectCard(dx < 0 ? activeIdx + 1 : activeIdx - 1);
      }
    },
    { passive: true }
  );

  stage.addEventListener('click', () => {
    if (swipeConsumed) {
      swipeConsumed = false;
      return;
    }
    selectCard(activeIdx + 1);
  });

  // Pre-decode all 4 About deck images smoothly so first 3D flip renders at zero stutter
  cards.forEach((c) => {
    const img = c.querySelector('img');
    img?.decode?.().catch(() => {});
  });

  if (window.matchMedia('(pointer: fine)').matches) {
    let stageRect = stage.getBoundingClientRect();
    stage.addEventListener('pointerenter', () => {
      stageRect = stage.getBoundingClientRect();
    }, { passive: true });

    stage.addEventListener(
      'pointermove',
      (e) => {
        if (pendingTilt) return;
        pendingTilt = true;
        const { clientX, clientY } = e;
        requestAnimationFrame(() => {
          pendingTilt = false;
          const px = ((clientX - stageRect.left) / Math.max(1, stageRect.width)) * 100;
          const py = ((clientY - stageRect.top) / Math.max(1, stageRect.height)) * 100;
          stage.style.setProperty('--mx', `${px.toFixed(1)}%`);
          stage.style.setProperty('--my', `${py.toFixed(1)}%`);
          if (!prefersReduced()) {
            const rx = ((py - 50) / 50) * -3.5;
            const ry = ((px - 50) / 50) * 4.5;
            stage.style.transform = `perspective(1100px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
          }
        });
      },
      { passive: true }
    );

    stage.addEventListener('pointerleave', () => {
      stage.style.transform = '';
    });
  }
}

function initAboutTabs() {
  const tabs = Array.from(document.querySelectorAll('[data-story-tab]'));
  const panels = Array.from(document.querySelectorAll('.story-panel'));
  if (!tabs.length) return;

  function activateTab(nextTab, withSound = true) {
    tabs.forEach((tab) => {
      const selected = tab === nextTab;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      tab.classList.toggle('is-active', selected);
    });

    if (withSound) sfx.playTick(620);

    const targetId = nextTab.getAttribute('aria-controls');
    panels.forEach((panel) => {
      const isMatch = panel.id === targetId;
      panel.hidden = !isMatch;
      panel.classList.toggle('is-active', isMatch);
      if (isMatch) {
        gsap.fromTo(panel, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' });
      }
    });
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => activateTab(tab, true));

    tab.addEventListener('keydown', (e) => {
      let nextIdx = idx;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = tabs.length - 1;
      else return;

      e.preventDefault();
      tabs[nextIdx].focus();
      activateTab(tabs[nextIdx], true);
    });
  });
}

function initCapabilityQuad() {
  if (!window.matchMedia('(pointer: fine)').matches) return;

  // Interactive 3D Holo Ticket Foil inside UDAAN Showcase Plate
  document.querySelectorAll('[data-tilt-foil]').forEach((foil) => {
    const parentTile = foil.closest('.project-tile-featured') || foil;
    let rect = parentTile.getBoundingClientRect();
    let pending = false;
    let gx = 50;
    let gy = 50;
    let rx = 0;
    let ry = 0;

    parentTile.addEventListener('pointerenter', () => {
      rect = parentTile.getBoundingClientRect();
    });

    parentTile.addEventListener(
      'pointermove',
      (e) => {
        const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
        const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
        gx = (nx + 0.5) * 100;
        gy = (ny + 0.5) * 100;
        ry = nx * 14;
        rx = -ny * 10;
        if (pending) return;
        pending = true;
        requestAnimationFrame(() => {
          pending = false;
          foil.style.setProperty('--gx', `${gx.toFixed(1)}%`);
          foil.style.setProperty('--gy', `${gy.toFixed(1)}%`);
          foil.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        });
      },
      { passive: true }
    );

    parentTile.addEventListener('pointerleave', () => {
      foil.style.transform = '';
    });
  });

  // Subtle rAF cursor radial spotlight across Project Exhibition Plates
  document.querySelectorAll('.project-plate').forEach((plate) => {
    let rect = plate.getBoundingClientRect();
    let pending = false;
    let px = 50;
    let py = 50;

    plate.addEventListener('pointerenter', () => {
      rect = plate.getBoundingClientRect();
    });

    plate.addEventListener(
      'pointermove',
      (e) => {
        px = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
        py = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
        if (pending) return;
        pending = true;
        requestAnimationFrame(() => {
          pending = false;
          plate.style.setProperty('--px', `${px.toFixed(1)}%`);
          plate.style.setProperty('--py', `${py.toFixed(1)}%`);
        });
      },
      { passive: true }
    );
  });
}

function classifyClinicPrompt(rawText) {
  const q = rawText.toLowerCase();
  if (/(pain|urgent|emergen|bleed|swell|fever|accident|severe)/.test(q)) {
    return {
      intent: 'URGENT_CARE',
      route: 'WHATSAPP + DESK',
      sla: 'PRIORITY // < 2 MIN CALL',
      reply:
        'Priority dental pain flagged. Alerting the on-duty coordinator at the reception desk right now for an immediate callback, while holding our next urgent triage opening.',
    };
  }
  if (/(reschedule|move|change|cancel|postpone|earlier|later)/.test(q)) {
    return {
      intent: 'RESCHEDULE',
      route: 'WHATSAPP -> SYNC',
      sla: 'AUTO-UPDATED // ZERO HOLD',
      reply:
        'Got it — I have moved your upcoming appointment to Saturday at 10:30 AM with Dr. Patel and synced a confirmation summary to the patient ledger.',
    };
  }
  if (/(hour|timing|open|close|fee|cost|price|charge|location|address|Sunday|sat)/.test(q)) {
    return {
      intent: 'HOURS_FEES',
      route: 'WEB KNOWLEDGE',
      sla: 'RESOLVED // 0.3s',
      reply:
        'OPD Hours: Mon–Sat, 9:30 AM – 1:30 PM & 4:30 PM – 8:00 PM. Consultation fees are shared clearly at check-in. Would you like me to reserve a morning or evening slot?',
    };
  }
  if (/(slot|book|appointment|visit|tomorrow|evening|morning|dental|checkup|consultation)/.test(q)) {
    return {
      intent: 'SLOT_BOOKING',
      route: 'WEB + WHATSAPP',
      sla: 'CONFIRMED // RECEPTION SYNCED',
      reply:
        'Evening checkup openings tomorrow are available at 5:30 PM and 6:15 PM. Tentatively holding 5:30 PM — your intake details and confirmation reminder are queued cleanly.',
    };
  }
  return {
    intent: 'TRIAGE_LOGGED',
    route: 'AI -> RECEPTION',
    sla: 'LOGGED // READY FOR STAFF',
    reply:
      'Thank you for sharing those details. I have logged your patient inquiry under Reception Queue so our coordinator can confirm your doctor availability cleanly.',
  };
}

function initCapabilityAiSandbox() {
  const capSection = document.querySelector('#capabilities');
  if (!capSection) return;

  const viewTabs = Array.from(capSection.querySelectorAll('[data-cap-view-tab]'));
  const viewPanels = Array.from(capSection.querySelectorAll('[data-cap-panel]'));
  const launchBtn = capSection.querySelector('[data-cap-demo-trigger]');
  const aiRow = capSection.querySelector('[data-cap-mode="ai"]');

  const logEl = capSection.querySelector('[data-ai-log]');
  const intentEl = capSection.querySelector('[data-ai-intent]');
  const routeEl = capSection.querySelector('[data-ai-route]');
  const slaEl = capSection.querySelector('[data-ai-sla]');
  const formEl = capSection.querySelector('[data-ai-demo-form]');
  const inputEl = capSection.querySelector('[data-ai-input]');
  const resetBtn = capSection.querySelector('[data-ai-reset]');
  const presetBtns = Array.from(capSection.querySelectorAll('[data-ai-preset]'));

  function switchCapView(targetView) {
    viewTabs.forEach((tab) => {
      const active = tab.dataset.capViewTab === targetView;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    viewPanels.forEach((panel) => {
      const match = panel.dataset.capPanel === targetView;
      panel.hidden = !match;
    });
  }

  viewTabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => {
      sfx.playTick(600);
      switchCapView(tab.dataset.capViewTab || 'spatial');
    });
    tab.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const next = viewTabs[(idx + (e.key === 'ArrowRight' ? 1 : -1) + viewTabs.length) % viewTabs.length];
      next.focus();
      switchCapView(next.dataset.capViewTab || 'spatial');
    });
  });

  if (launchBtn) {
    launchBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      sfx.playChord();
      aiRow?.click();
      switchCapView('ai-demo');
      if (window.innerWidth < 928) {
        document.getElementById('cap-panel-ai')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      setTimeout(() => inputEl?.focus({ preventScroll: true }), 180);
    });
  }

  if (!logEl || !formEl || !inputEl) return;

  let replyTimer = null;

  function appendMessage(role, text, isThinking = false) {
    const bubble = document.createElement('div');
    bubble.className = `ai-msg ${role === 'user' ? 'ai-msg-user' : 'ai-msg-bot'}`;
    if (isThinking) bubble.dataset.aiThinking = 'true';

    const tag = document.createElement('span');
    tag.className = 'ai-msg-role mono-tag';
    tag.textContent = role === 'user' ? 'PATIENT' : 'KAVIQ CLINIC AI';

    const body = document.createElement('p');
    body.textContent = text;

    bubble.append(tag, body);
    logEl.appendChild(bubble);
    logEl.scrollTop = logEl.scrollHeight;
    return bubble;
  }

  function runScenario(messageText) {
    const clean = messageText.trim();
    if (!clean) return;

    clearTimeout(replyTimer);
    logEl.querySelectorAll('[data-ai-thinking]').forEach((n) => n.remove());

    sfx.playTick(680);
    appendMessage('user', clean);

    if (intentEl) intentEl.textContent = 'TRIAGING...';
    if (slaEl) slaEl.textContent = 'PROCESSING';

    const thinkingNode = appendMessage('bot', 'Classifying intent & checking clinic slot table...', true);

    replyTimer = setTimeout(() => {
      thinkingNode.remove();
      const outcome = classifyClinicPrompt(clean);
      if (intentEl) intentEl.textContent = outcome.intent;
      if (routeEl) routeEl.textContent = outcome.route;
      if (slaEl) slaEl.textContent = outcome.sla;
      appendMessage('bot', outcome.reply);
      sfx.playTick(820);
    }, 280);
  }

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const promptText = btn.getAttribute('data-ai-preset') || '';
      runScenario(promptText);
    });
  });

  formEl.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = inputEl.value.trim();
    if (!val) return;
    inputEl.value = '';
    runScenario(val);
  });

  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.isComposing) {
      e.preventDefault();
    }
  });

  resetBtn?.addEventListener('click', () => {
    clearTimeout(replyTimer);
    logEl.innerHTML = '';
    appendMessage(
      'bot',
      'Hi! Try a quick scenario below or type a patient message (appointments, fees, rescheduling, or urgent pain triage).'
    );
    if (intentEl) intentEl.textContent = 'READY';
    if (routeEl) routeEl.textContent = 'WEB + WHATSAPP';
    if (slaEl) slaEl.textContent = 'STANDBY';
    sfx.playTick(540);
  });
}

function initStackMatrix() {
  const noteEl = document.querySelector('[data-stack-note]');
  const titleEl = document.querySelector('[data-stack-title]');
  const dockEl = document.querySelector('[data-stack-dock]');
  const iconUseEl = document.querySelector('[data-stack-icon-use]');
  const pills = Array.from(document.querySelectorAll('.stack-pill'));
  if (!noteEl || !pills.length) return;

  pills.forEach((pill) => {
    const showNote = (isClick = false) => {
      pills.forEach((p) => p.classList.remove('is-active'));
      pill.classList.add('is-active');
      const brandColor = pill.dataset.brandColor || '#fec504';
      if (dockEl) dockEl.style.setProperty('--active-skill-color', brandColor);
      if (iconUseEl && pill.dataset.skillIcon) {
        iconUseEl.setAttribute('href', `#${pill.dataset.skillIcon}`);
      }
      if (titleEl) {
        const name = (pill.dataset.skillName || pill.textContent || '').toUpperCase();
        titleEl.textContent = `${name} // IN PRODUCTION`;
      }
      noteEl.textContent = pill.dataset.note || '';
      if (isClick) sfx.playKey();
    };
    pill.addEventListener('pointerenter', () => showNote(false));
    pill.addEventListener('focus', () => showNote(false));
    pill.addEventListener('click', () => showNote(true));
  });
}

const WORK_STAGE_MOCKUPS = {
  udaan: `
    <div class="mock-win mock-udaan">
      <div class="mock-bar"><span>UDAAN // EVENT OPS</span><span class="mock-pill-gold">LIVE PORTAL</span></div>
      <div class="mock-kpis">
        <div><strong>01</strong><span>REGISTRATION INTAKE</span></div>
        <div><strong>02</strong><span>PAYMENT VERIFIED</span></div>
        <div><strong>03</strong><span>ORGANIZER SYNC</span></div>
      </div>
      <div class="mock-tracks">
        <div class="mock-line"><span>ONBOARDING QUEUE</span><i style="width:92%"></i></div>
        <div class="mock-line"><span>CHECK-IN LEDGER</span><i style="width:84%"></i></div>
      </div>
    </div>`,
  kaviq: `
    <div class="mock-win mock-kaviq">
      <div class="mock-bar"><span>KAVIQ // STUDIO</span><span class="mock-pill-outline">IDENTITY &amp; 3D WEB</span></div>
      <div class="mock-canvas-art">
        <div class="mock-ring"></div>
        <div class="mock-monogram">KAVIQ</div>
      </div>
      <div class="mock-palette-row">
        <span style="background:#fec504"></span>
        <span style="background:#f7f5ee"></span>
        <span style="background:#38bdf8"></span>
        <em>BRAND &middot; MOTION &middot; PRODUCT</em>
      </div>
    </div>`,
  'dcode-institute': `
    <div class="mock-win mock-dcode">
      <div class="mock-bar"><span>DCODE INSTITUTE</span><span class="mock-pill-gold">EDTECH PORTAL</span></div>
      <div class="mock-modules">
        <div><span>01</span><strong>CURRICULUM TRACKS</strong></div>
        <div><span>02</span><strong>MENTORSHIP IDENTITY</strong></div>
        <div><span>03</span><strong>STUDENT INQUIRY FLOW</strong></div>
      </div>
    </div>`,
  'kaviq-clinic': `
    <div class="mock-win mock-clinic">
      <div class="mock-bar"><span>KAVIQ CLINIC AI</span><span class="mock-pill-cyan">WEB + WHATSAPP</span></div>
      <div class="mock-chat">
        <p class="chat-in">"Need an evening dental slot tomorrow."</p>
        <p class="chat-ai">Slot confirmed for 5:30 PM &middot; Intake logged for reception.</p>
      </div>
    </div>`,
  'personal-knowledge-ai': `
    <div class="mock-win mock-knowledge">
      <div class="mock-bar"><span>KNOWLEDGE AI // LAB</span><span class="mock-pill-outline">PYTHON + MONGODB</span></div>
      <div class="mock-query">Query: "Summarize distributed DB notes..."</div>
      <div class="mock-nodes">
        <span>INDEXED CHUNKS</span>
        <span>SEMANTIC MATCH</span>
        <span>INSTANT CONTEXT</span>
      </div>
    </div>`,
};

function initPhilosophyLens() {
  const wrap = document.querySelector('[data-story-lens]');
  if (!wrap) return;
  const tabs = Array.from(wrap.querySelectorAll('[data-phil-tab]'));
  const badgeEl = wrap.querySelector('[data-phil-step-badge]');
  const titleEl = wrap.querySelector('[data-phil-title]');
  const copyEl = wrap.querySelector('[data-phil-copy]');
  const outEl = wrap.querySelector('[data-phil-output]');

  const stages = [
    {
      badge: 'STAGE 01 / 03',
      title: 'Clarity Before Code',
      copy: 'Mapping user friction, business workflows, and core value first — ensuring every interface serves a real purpose instead of decorative noise.',
      output: 'PRODUCT SPEC & SYSTEM FLOW',
    },
    {
      badge: 'STAGE 02 / 03',
      title: 'Integrated Engineering & Brand',
      copy: 'Connecting responsive React interfaces, Python/Flask APIs, structured databases, and cohesive visual identity under one unified product architecture.',
      output: 'FULL-STACK UI + API SYSTEM',
    },
    {
      badge: 'STAGE 03 / 03',
      title: 'Built to Ship & Scale',
      copy: 'Delivering production-ready platforms and AI automation flows validated for clarity, mobile responsiveness, and measurable real-world usability.',
      output: 'PRODUCTION DEPLOY & IMPACT',
    },
  ];

  tabs.forEach((tab) => {
    const idx = Number(tab.dataset.philTab || 0);
    const selectStage = () => {
      const s = stages[idx] || stages[0];
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      if (badgeEl) badgeEl.textContent = s.badge;
      if (titleEl) titleEl.textContent = s.title;
      if (copyEl) copyEl.textContent = s.copy;
      if (outEl) outEl.textContent = s.output;
    };
    tab.addEventListener('click', () => {
      sfx.playTick(540 + idx * 80);
      selectStage();
    });
    tab.addEventListener('pointerenter', selectStage);
  });
}

function initWorkFiltersAndPreview() {
  const filterBtns = Array.from(document.querySelectorAll('[data-filter]'));
  const items = Array.from(document.querySelectorAll('.project-tile'));
  const stageEl = document.querySelector('[data-work-stage]');
  const mockupEl = document.querySelector('[data-stage-mockup]');
  const kickerEl = document.querySelector('[data-stage-kicker]');
  const catEl = document.querySelector('[data-stage-category]');
  const titleEl = document.querySelector('[data-stage-title]');
  const summaryEl = document.querySelector('[data-stage-summary]');
  const metricsEl = document.querySelector('[data-stage-metrics]');
  const stackEl = document.querySelector('[data-stage-stack]');
  const openActiveBtn = document.querySelector('[data-open-active-project]');

  if (!items.length) return;

  let activeId = PROJECTS[0].id;
  let scrollSyncPausedUntil = 0;

  function renderStage(projectId, fromScroll = false) {
    if (!projectId || projectId === activeId) return;
    const p = PROJECTS.find((item) => item.id === projectId) || PROJECTS[0];
    if (!p || !stageEl) return;

    activeId = p.id;
    items.forEach((row) => row.classList.toggle('is-active', row.dataset.projectId === p.id));
    stageEl.setAttribute('data-tone', p.tone);
    if (kickerEl) kickerEl.textContent = `${p.index} // ${p.year}`;
    if (catEl) catEl.textContent = p.categoryLabel;
    if (mockupEl) {
      mockupEl.innerHTML = WORK_STAGE_MOCKUPS[p.id] || '';
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        gsap.fromTo(
          mockupEl,
          { opacity: 0.25, y: fromScroll ? 12 : 6, scale: 0.97 },
          { opacity: 1, y: 0, scale: 1, duration: 0.36, ease: 'power3.out', overwrite: true, clearProps: 'transform' }
        );
      }
    }
    if (titleEl) titleEl.textContent = p.title;
    if (summaryEl) summaryEl.textContent = p.summary;
    if (stackEl) stackEl.textContent = p.stack.join(' · ');
    if (openActiveBtn) openActiveBtn.setAttribute('data-open-active-project', p.id);

    if (metricsEl) {
      metricsEl.innerHTML = '';
      p.metrics.forEach((m) => {
        const box = document.createElement('div');
        box.className = 'stage-metric-chip';
        const strong = document.createElement('strong');
        strong.textContent = m.value;
        const span = document.createElement('span');
        span.textContent = m.label;
        box.append(strong, span);
        metricsEl.appendChild(box);
      });
    }
  }

  activeId = '';
  renderStage(PROJECTS[0].id, false);

  items.forEach((row) => {
    const id = row.dataset.projectId;
    const triggerBtn = row.querySelector('[data-select-project]') || row;
    triggerBtn.addEventListener('pointerenter', () => {
      scrollSyncPausedUntil = performance.now() + 900;
      renderStage(id, false);
    });
    triggerBtn.addEventListener('focus', () => {
      scrollSyncPausedUntil = performance.now() + 900;
      renderStage(id, false);
    });
    triggerBtn.addEventListener('click', () => {
      scrollSyncPausedUntil = performance.now() + 900;
      renderStage(id, false);
    });
  });

  const workSection = document.querySelector('#work');
  let scrollSyncPending = false;
  const syncActiveRowFromScroll = () => {
    scrollSyncPending = false;
    if (performance.now() < scrollSyncPausedUntil || !workSection) return;
    const wRect = workSection.getBoundingClientRect();
    const vh = window.innerHeight || 900;
    if (wRect.bottom < 120 || wRect.top > vh - 120) return;

    const targetY = vh * 0.44;
    let bestRow = null;
    let bestDist = Infinity;
    for (const row of items) {
      if (row.hidden) continue;
      const r = row.getBoundingClientRect();
      if (r.height === 0 || r.bottom < 80 || r.top > vh - 60) continue;
      const mid = r.top + r.height * 0.5;
      const dist = Math.abs(mid - targetY);
      if (dist < bestDist) {
        bestDist = dist;
        bestRow = row;
      }
    }
    if (bestRow?.dataset.projectId) {
      renderStage(bestRow.dataset.projectId, true);
    }
  };

  window.addEventListener(
    'scroll',
    () => {
      if (scrollSyncPending) return;
      scrollSyncPending = true;
      requestAnimationFrame(syncActiveRowFromScroll);
    },
    { passive: true }
  );

  if (openActiveBtn) {
    openActiveBtn.addEventListener('click', () => {
      const activeId = openActiveBtn.getAttribute('data-open-active-project') || PROJECTS[0].id;
      const modalTrigger = document.querySelector(`[data-open-project="${activeId}"]`);
      if (modalTrigger) modalTrigger.click();
    });
  }

  if (filterBtns.length) {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter;
        sfx.playTick(620);
        filterBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });

        const visibleItems = [];
        items.forEach((item) => {
          const cats = (item.dataset.category || '').split(/\s+/);
          const match = filter === 'all' || cats.includes(filter);
          item.hidden = !match;
          if (match) visibleItems.push(item);
        });

        if (visibleItems.length) {
          const activeVisible = visibleItems.find((el) => el.classList.contains('is-active')) || visibleItems[0];
          if (activeVisible?.dataset.projectId) renderStage(activeVisible.dataset.projectId);
          gsap.fromTo(
            visibleItems,
            { opacity: 0, y: 12 },
            { opacity: 1, y: 0, duration: 0.34, stagger: 0.04, ease: 'power2.out', clearProps: 'transform' }
          );
        }
      });
    });
  }
}

function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit() {
  return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay());
}

async function closeTopLayer(element) {
  if (!supportsTopLayerExit()) {
    element.setAttribute('data-closing', '');
    const animations = element.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((r) => setTimeout(r, 1000)),
      ]);
    }
    if (!element.hasAttribute('data-closing')) return;
    element.removeAttribute('data-closing');
  }
  element.close();
}

function initProjectDialog() {
  const dialog = document.getElementById('project-dialog');
  if (!dialog) return;

  const titleEl = document.getElementById('dialog-project-title');
  const categoryEl = dialog.querySelector('[data-dialog-category]');
  const summaryEl = dialog.querySelector('[data-dialog-summary]');
  const visualEl = dialog.querySelector('[data-dialog-visual]');
  const visualArtEl = dialog.querySelector('[data-dialog-art]');
  const yearEl = dialog.querySelector('[data-dialog-year]');
  const challengeEl = dialog.querySelector('[data-dialog-challenge]');
  const solutionEl = dialog.querySelector('[data-dialog-solution]');
  const metricsEl = dialog.querySelector('[data-dialog-metrics]');
  const stackEl = dialog.querySelector('[data-dialog-stack]');
  const closeBtn = dialog.querySelector('[data-dialog-close]');
  const prevBtn = dialog.querySelector('[data-dialog-prev]');
  const nextBtn = dialog.querySelector('[data-dialog-next]');

  let currentIdx = 0;

  function renderProject(index) {
    currentIdx = (index + PROJECTS.length) % PROJECTS.length;
    const p = PROJECTS[currentIdx];

    if (titleEl) titleEl.textContent = p.title;
    if (categoryEl) categoryEl.textContent = `${p.index} // ${p.categoryLabel}`;
    if (summaryEl) summaryEl.textContent = p.summary;
    if (visualEl) visualEl.setAttribute('data-tone', p.tone);
    if (visualArtEl && PROJECT_ART_SVGS[p.id]) {
      visualArtEl.innerHTML = `<svg class="dialog-art-svg" viewBox="0 0 240 120" fill="none">${PROJECT_ART_SVGS[p.id]}</svg>`;
      gsap.fromTo(visualArtEl, { opacity: 0.25, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.36, ease: 'power2.out' });
    }
    if (yearEl) yearEl.textContent = `${p.index} // ${p.year}`;
    if (challengeEl) challengeEl.textContent = p.challenge;
    if (solutionEl) solutionEl.textContent = p.solution;

    if (metricsEl) {
      metricsEl.innerHTML = '';
      p.metrics.forEach((m) => {
        const div = document.createElement('div');
        div.className = 'dialog-metric-item';
        const strong = document.createElement('strong');
        strong.textContent = m.value;
        const span = document.createElement('span');
        span.textContent = m.label;
        div.append(strong, span);
        metricsEl.appendChild(div);
      });
    }

    if (stackEl) {
      stackEl.innerHTML = '';
      p.stack.forEach((tech) => {
        const li = document.createElement('li');
        li.textContent = tech;
        stackEl.appendChild(li);
      });
    }
  }

  document.querySelectorAll('[data-open-project]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-open-project');
      const idx = PROJECTS.findIndex((p) => p.id === id);
      renderProject(idx >= 0 ? idx : 0);
      dialog.removeAttribute('data-closing');
      dialog.showModal();
    });
  });

  if (closeBtn) closeBtn.addEventListener('click', () => closeTopLayer(dialog));
  if (prevBtn) prevBtn.addEventListener('click', () => renderProject(currentIdx - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => renderProject(currentIdx + 1));

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeTopLayer(dialog);
  });

  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      sfx.playTick(580);
      renderProject(currentIdx - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      sfx.playTick(680);
      renderProject(currentIdx + 1);
    }
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      closeTopLayer(dialog);
    }
  });
}

function initApproachInteractiveConduit() {
  const deck = document.querySelector('[data-approach-deck]');
  if (!deck) return;

  const buttons = Array.from(deck.querySelectorAll('[data-approach-step]'));
  const beamEl = deck.querySelector('[data-approach-beam]');
  const panelEl = deck.querySelector('[data-approach-panel]');
  const numEl = deck.querySelector('[data-approach-num]');
  const verbEl = deck.querySelector('[data-approach-verb]');
  const svgEl = deck.querySelector('[data-approach-svg]');
  const badgeEl = deck.querySelector('[data-approach-badge]');
  const tagEl = deck.querySelector('[data-approach-tag]');
  const titleEl = deck.querySelector('[data-approach-title]');
  const descEl = deck.querySelector('[data-approach-desc]');
  const pointsEl = deck.querySelector('[data-approach-points]');
  const prevBtn = deck.querySelector('[data-approach-prev]');
  const nextBtn = deck.querySelector('[data-approach-next]');
  if (!buttons.length) return;

  const steps = [
    {
      num: '01',
      verb: 'Understand.',
      badge: '01 / 05 — DISCOVER',
      tag: 'Problem Map',
      title: 'Understand the problem.',
      desc: 'Before touching code or pixels, I unpack business goals, user bottlenecks, and operational constraints so we solve the real underlying challenge.',
      points: [
        'Stakeholder goals & user journey mapping',
        'Scope boundaries & priority workflows',
        'Technical & operational feasibility check',
      ],
      svg: `<svg viewBox="0 0 260 130" fill="none"><circle cx="130" cy="65" r="46" stroke="#fec504" stroke-opacity=".28" stroke-dasharray="4 5"/><circle cx="130" cy="65" r="24" stroke="#f7f5ee" stroke-opacity=".4"/><polygon points="154,41 136,71 106,89 124,59" fill="#fec504" fill-opacity=".85"/><circle cx="62" cy="40" r="4" fill="#38bdf8"/><circle cx="198" cy="90" r="4" fill="#fec504"/><path d="M66 42L108 58M194 88L152 72" stroke="#f7f5ee" stroke-opacity=".28"/></svg>`,
    },
    {
      num: '02',
      verb: 'Architect.',
      badge: '02 / 05 — STRATEGIZE',
      tag: 'System Blueprint',
      title: 'Plan the solution.',
      desc: 'Define the product structure, database schema, automation touchpoints, and focused technology roadmap tailored cleanly to the idea.',
      points: [
        'Relational & document database schema',
        'Frontend routes, APIs & AI touchpoints',
        'Lean performance & milestone plan',
      ],
      svg: `<svg viewBox="0 0 260 130" fill="none"><rect x="30" y="24" width="60" height="28" rx="6" stroke="#fec504" stroke-width="1.4"/><rect x="102" y="51" width="60" height="28" rx="6" stroke="#f7f5ee" stroke-opacity=".6"/><rect x="174" y="78" width="56" height="28" rx="6" stroke="#38bdf8" stroke-width="1.4"/><path d="M90 38h22v13M162 65h22v13" stroke="#fec504" stroke-opacity=".6" stroke-dasharray="3 3"/></svg>`,
    },
    {
      num: '03',
      verb: 'Sculpt.',
      badge: '03 / 05 — DESIGN',
      tag: 'Visual & UI System',
      title: 'Create the experience.',
      desc: 'Craft cohesive visual identity, typography hierarchy, tactile UI interfaces, and intentional motion flow so every screen feels memorable.',
      points: [
        'Editorial typography & color contrast system',
        'Interactive layout choreography & responsiveness',
        'Bespoke iconography & brand storytelling',
      ],
      svg: `<svg viewBox="0 0 260 130" fill="none"><rect x="44" y="22" width="172" height="86" rx="10" stroke="#f7f5ee" stroke-opacity=".25"/><rect x="58" y="36" width="68" height="58" rx="6" fill="#fec504" fill-opacity=".18" stroke="#fec504"/><line x1="138" y1="44" x2="200" y2="44" stroke="#f7f5ee" stroke-width="2"/><line x1="138" y1="58" x2="188" y2="58" stroke="#f7f5ee" stroke-opacity=".5" stroke-width="2"/><rect x="138" y="72" width="44" height="16" rx="8" fill="#fec504"/></svg>`,
    },
    {
      num: '04',
      verb: 'Engineer.',
      badge: '04 / 05 — DEVELOP',
      tag: 'Production Build',
      title: 'Build and refine.',
      desc: 'Engineer fast frontends, Flask/Python APIs, databases, interactive 3D scenes, and AI integrations while refining every micro-detail.',
      points: [
        'Modular UI components & RESTful endpoints',
        'GPU-composited animations & zero layout shift',
        'Cross-viewport testing on desktop & mobile',
      ],
      svg: `<svg viewBox="0 0 260 130" fill="none"><polyline points="92,42 64,65 92,88" stroke="#fec504" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><polyline points="168,42 196,65 168,88" stroke="#fec504" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><line x1="140" y1="34" x2="120" y2="96" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    },
    {
      num: '05',
      verb: 'Launch.',
      badge: '05 / 05 — DELIVER',
      tag: 'Deploy & Iterate',
      title: 'Launch and improve.',
      desc: 'Deploy a reliable, production-ready solution, validate real-world speed and clarity, and iterate smoothly as business needs grow.',
      points: [
        'Production edge deploy & SEO readiness',
        'Speed verification & live handoff clarity',
        'Post-launch iteration as metrics evolve',
      ],
      svg: `<svg viewBox="0 0 260 130" fill="none"><circle cx="130" cy="65" r="44" stroke="#fec504" stroke-opacity=".22"/><circle cx="130" cy="65" r="28" stroke="#38bdf8" stroke-opacity=".35"/><path d="M116 67l10 10 20-24" stroke="#fec504" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    },
  ];

  let currentIdx = 0;

  function activateStep(idx, scrollTab = false) {
    currentIdx = ((idx % steps.length) + steps.length) % steps.length;
    const step = steps[currentIdx];

    buttons.forEach((btn, i) => {
      const active = i === currentIdx;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
      if (active && scrollTab) {
        btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    });

    if (beamEl) beamEl.style.transform = `scaleX(${((currentIdx + 1) / steps.length).toFixed(2)})`;
    if (panelEl) panelEl.setAttribute('aria-labelledby', `app-tab-${currentIdx}`);
    if (numEl) numEl.textContent = step.num;
    if (verbEl) verbEl.textContent = step.verb;
    if (svgEl) svgEl.innerHTML = step.svg;
    if (badgeEl) badgeEl.textContent = step.badge;
    if (tagEl) tagEl.textContent = step.tag;
    if (titleEl) titleEl.textContent = step.title;
    if (descEl) descEl.textContent = step.desc;

    if (pointsEl) {
      pointsEl.innerHTML = '';
      step.points.forEach((pt) => {
        const li = document.createElement('li');
        li.textContent = pt;
        pointsEl.appendChild(li);
      });
    }
  }

  activateStep(0);

  buttons.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      sfx.playTick(520 + idx * 65);
      activateStep(idx, true);
    });
    btn.addEventListener('keydown', (e) => {
      let nextIdx = idx;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = (idx + 1) % buttons.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = (idx - 1 + buttons.length) % buttons.length;
      else return;
      e.preventDefault();
      buttons[nextIdx].focus();
      sfx.playTick(520 + nextIdx * 65);
      activateStep(nextIdx, true);
    });
  });

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      sfx.playTick(540);
      activateStep(currentIdx - 1, true);
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      sfx.playTick(660);
      activateStep(currentIdx + 1, true);
    });
  }
}

function initKineticLab() {
  const stage = document.querySelector('[data-kinetic-stage]');
  const wordEl = document.querySelector('[data-kinetic-word]');
  const telemetryEl = document.querySelector('[data-lab-telemetry]');
  const customInput = document.querySelector('[data-lab-custom-word]');
  const modeBtns = Array.from(document.querySelectorAll('[data-physics-mode]'));
  const wordBtns = Array.from(document.querySelectorAll('[data-word-choice]'));
  if (!stage || !wordEl) return;

  let letters = Array.from(wordEl.querySelectorAll('span'));
  let mode = 'wave';
  let ptrX = 0;
  let ptrY = 0;
  let movePending = false;
  let isActive = false;

  let cachedCenters = [];

  function setWord(word) {
    const clean = (word || 'PARTHIV').toUpperCase().slice(0, 12);
    wordEl.setAttribute('aria-label', `Interactive word ${clean}`);
    wordEl.innerHTML = '';
    for (const ch of clean) {
      const span = document.createElement('span');
      span.setAttribute('aria-hidden', 'true');
      span.textContent = ch === ' ' ? '\u00A0' : ch;
      wordEl.appendChild(span);
    }
    letters = Array.from(wordEl.querySelectorAll('span'));
    cachedCenters = [];
    triggerBurst();
  }

  function triggerBurst() {
    sfx.playChord();
    cachedCenters = [];
    letters.forEach((l) => {
      l.style.transform = '';
    });
    gsap.fromTo(
      letters,
      { y: -28, scale: 0.78, rotate: -9 },
      { y: 0, scale: 1, rotate: 0, duration: 0.65, stagger: 0.035, ease: 'elastic.out(1, 0.45)', overwrite: 'auto', clearProps: 'transform' }
    );
  }

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.physicsMode || 'wave';
      modeBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      triggerBurst();
    });
  });

  wordBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const word = btn.dataset.wordChoice || 'PARTHIV';
      if (customInput) customInput.value = '';
      wordBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      setWord(word);
    });
  });

  customInput?.addEventListener('input', () => {
    const val = customInput.value.trim();
    if (val) {
      wordBtns.forEach((b) => {
        b.classList.remove('is-active');
        b.setAttribute('aria-pressed', 'false');
      });
      setWord(val);
    } else if (wordBtns[0]) {
      wordBtns[0].classList.add('is-active');
      wordBtns[0].setAttribute('aria-pressed', 'true');
      setWord(wordBtns[0].dataset.wordChoice || 'PARTHIV');
    }
  });

  wordEl.addEventListener('click', triggerBurst);
  stage.addEventListener('click', (e) => {
    if (e.target.closest('button, input, .kinetic-canvas-word')) return;
    triggerBurst();
  });

  wordEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerBurst();
    }
  });

  const cacheLabCenters = () => {
    cachedCenters = letters.map((letter) => {
      const r = letter.getBoundingClientRect();
      return { cx: r.left + r.width * 0.5, cy: r.top + r.height * 0.5 };
    });
  };
  window.addEventListener('resize', () => { cachedCenters = []; }, { passive: true });
  window.addEventListener('scroll', () => { cachedCenters = []; }, { passive: true });
  stage.addEventListener('pointerenter', cacheLabCenters, { passive: true });

  function applyPointerFrame() {
    movePending = false;
    if (!isActive || !letters.length) return;

    if (cachedCenters.length !== letters.length) cacheLabCenters();
    const centers = cachedCenters;

    let peakForce = 0;
    const radius = 220;

    for (let i = 0; i < letters.length; i++) {
      const { cx, cy } = centers[i];
      const dx = ptrX - cx;
      const dy = ptrY - cy;
      const dist = Math.hypot(dx, dy);
      const force = Math.max(0, 1 - dist / radius);
      if (force > peakForce) peakForce = force;

      let tx = 0;
      let ty = 0;
      let rot = 0;
      let sc = 1;
      let skx = 0;

      if (mode === 'wave') {
        ty = -force * 40;
        sc = 1 + force * 0.24;
        rot = force * (i % 2 === 0 ? -8 : 8);
      } else if (mode === 'repel') {
        const angle = Math.atan2(dy, dx);
        tx = -Math.cos(angle) * force * 44;
        ty = -Math.sin(angle) * force * 44;
        sc = 1 - force * 0.14;
        rot = force * 11;
      } else if (mode === 'skew') {
        skx = Math.max(-26, Math.min(26, (dx / 10) * force));
        ty = -force * 18;
        sc = 1 + force * 0.16;
      } else if (mode === 'vortex') {
        const angle = Math.atan2(dy, dx) + Math.PI * 0.45;
        tx = Math.cos(angle) * force * 50;
        ty = Math.sin(angle) * force * 44;
        rot = force * (i % 2 === 0 ? 28 : -28);
        sc = 1 + force * 0.26;
        skx = force * 10;
      }

      letters[i].style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) scale(${sc.toFixed(3)}) skewX(${skx.toFixed(1)}deg)`;
    }

    if (telemetryEl) {
      telemetryEl.textContent = `FORCE: ${peakForce.toFixed(2)} // X:${Math.round(ptrX)} Y:${Math.round(ptrY)}`;
    }
  }

  const clearLabLetters = () => {
    isActive = false;
    movePending = false;
    if (telemetryEl) telemetryEl.textContent = 'FORCE: 0.00 // CURSOR: READY';
    letters.forEach((l) => {
      l.style.transform = '';
    });
  };

  stage.addEventListener(
    'pointerdown',
    (e) => {
      if (e.target.closest('button, input')) return;
      ptrX = e.clientX;
      ptrY = e.clientY;
      isActive = true;
      if (!movePending) {
        movePending = true;
        requestAnimationFrame(applyPointerFrame);
      }
    },
    { passive: true }
  );

  stage.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch' && e.buttons === 0) return;
      ptrX = e.clientX;
      ptrY = e.clientY;
      isActive = true;
      if (movePending) return;
      movePending = true;
      requestAnimationFrame(applyPointerFrame);
    },
    { passive: true }
  );

  stage.addEventListener('pointerup', clearLabLetters);
  stage.addEventListener('pointercancel', clearLabLetters);
  stage.addEventListener('pointerleave', clearLabLetters);
}

function initContactSection() {
  const copyBtn = document.querySelector('[data-copy-email]');
  const copyBadge = document.querySelector('[data-copy-badge]');
  const copyLive = document.querySelector('[data-copy-live]');
  const briefField = document.getElementById('contact-brief');
  const scopeChips = Array.from(document.querySelectorAll('[data-scope-chip]'));

  if (scopeChips.length && briefField) {
    scopeChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        chip.classList.toggle('is-active');
        sfx.playTick(680);
        const activeScopes = scopeChips
          .filter((c) => c.classList.contains('is-active'))
          .map((c) => c.dataset.scopeChip);
        const cleanBody = briefField.value.replace(/^\[SCOPE:[^\]]+\]\s*/i, '');
        briefField.value = activeScopes.length
          ? `[SCOPE: ${activeScopes.join(' + ')}] ${cleanBody}`
          : cleanBody;
      });
    });
  }

  if (copyBtn && copyBadge) {
    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.getAttribute('data-copy-email') || '';
      try {
        await navigator.clipboard.writeText(email);
      } catch {
        // Clipboard permission fallback
      }
      copyBadge.textContent = 'COPIED!';
      if (copyLive) copyLive.textContent = `Copied ${email} to clipboard.`;
      setTimeout(() => {
        copyBadge.textContent = 'COPY EMAIL';
      }, 2200);
    });
  }

  const form = document.querySelector('[data-contact-form]');
  const fieldsWrap = document.querySelector('[data-contact-fields]');
  const submitBtn = document.querySelector('[data-submit-btn]');
  const submitLabel = document.querySelector('[data-submit-label]');
  const feedback = document.querySelector('[data-form-feedback]');
  const receiptEl = document.querySelector('[data-contact-receipt]');
  const receiptPill = document.querySelector('[data-receipt-pill]');
  const receiptTime = document.querySelector('[data-receipt-time]');
  const receiptTitle = document.querySelector('[data-receipt-title]');
  const receiptCopy = document.querySelector('[data-receipt-copy]');
  const receiptSummary = document.querySelector('[data-receipt-summary]');
  const receiptMailto = document.querySelector('[data-receipt-mailto]');
  const receiptGmail = document.querySelector('[data-receipt-gmail]');
  const receiptWhatsapp = document.querySelector('[data-receipt-whatsapp]');
  const receiptCopyBtn = document.querySelector('[data-receipt-copy-btn]');
  const receiptResetBtn = document.querySelector('[data-receipt-reset]');

  if (form && feedback) {
    const inputs = Array.from(form.querySelectorAll('input:not([type="hidden"]):not(.hp-field), textarea'));
    const flagged = new WeakSet();
    const announced = new WeakSet();

    const errorAnnouncer = document.createElement('div');
    errorAnnouncer.setAttribute('aria-live', 'polite');
    errorAnnouncer.className = 'visually-hidden';
    document.body.append(errorAnnouncer);
    let announceTimer = null;

    const linkFieldError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    };

    const syncFieldAria = (el, announce = false) => {
      if (!el?.matches?.('input, textarea')) return;
      const isInvalid = el.matches(':user-invalid') || !el.validity.valid;
      const shouldShow = el.matches(':user-invalid') || (flagged.has(el) && isInvalid);
      if (shouldShow) {
        el.setAttribute('aria-invalid', 'true');
        linkFieldError(el, true);
        el.classList.add('is-field-error');
        if (announce && !announced.has(el)) {
          announced.add(el);
          const errNode = document.getElementById(el.dataset.error || '');
          if (errNode) {
            clearTimeout(announceTimer);
            errorAnnouncer.textContent = '';
            announceTimer = setTimeout(() => {
              errorAnnouncer.textContent = errNode.textContent || '';
            }, 350);
          }
        }
      } else {
        el.setAttribute('aria-invalid', 'false');
        linkFieldError(el, false);
        el.classList.remove('is-field-error');
        flagged.delete(el);
        announced.delete(el);
      }
    };

    inputs.forEach((field) => {
      field.setAttribute('aria-invalid', 'false');
      field.addEventListener('blur', () => {
        if (field.value.trim() || flagged.has(field)) {
          flagged.add(field);
          syncFieldAria(field, true);
        }
      });
      field.addEventListener('input', () => {
        if (field.getAttribute('aria-invalid') === 'true') {
          if (field.validity.valid) {
            flagged.delete(field);
            syncFieldAria(field, false);
          }
        }
      });
    });

    let activeMailText = '';
    let activeMailSubject = '';
    let activeMailBody = '';

    receiptCopyBtn?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(activeMailText);
      } catch {
        legacyCopyText(activeMailText);
      }
      receiptCopyBtn.textContent = 'Copied Brief & Email ✓';
      sfx.playTick(760);
      setTimeout(() => {
        receiptCopyBtn.textContent = 'Copy Brief';
      }, 2200);
    });

    receiptResetBtn?.addEventListener('click', () => {
      if (receiptEl) receiptEl.hidden = true;
      if (fieldsWrap) fieldsWrap.hidden = false;
      form.reset();
      inputs.forEach((el) => {
        flagged.delete(el);
        announced.delete(el);
        el.setAttribute('aria-invalid', 'false');
        el.classList.remove('is-field-error');
        linkFieldError(el, false);
      });
      scopeChips.forEach((c) => c.classList.remove('is-active'));
      feedback.textContent = '';
      form.querySelector('#contact-name')?.focus();
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      feedback.textContent = '';

      if (!form.checkValidity()) {
        let firstInvalid = null;
        inputs.forEach((el) => {
          if (!el.validity.valid) {
            flagged.add(el);
            syncFieldAria(el, false);
            if (!firstInvalid) firstInvalid = el;
          }
        });
        feedback.textContent = 'Please complete the highlighted fields cleanly.';
        firstInvalid?.focus();
        gsap.fromTo(form, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1, 0.35)' });
        return;
      }

      const hpVal = form.querySelector('input[name="_honey"]')?.value?.trim() || '';
      if (hpVal) return;

      const name = form.querySelector('#contact-name')?.value?.trim() || 'Founder';
      const email = form.querySelector('#contact-email')?.value?.trim() || '';
      const brief = form.querySelector('#contact-brief')?.value?.trim() || '';
      const activeScopes = scopeChips
        .filter((c) => c.classList.contains('is-active'))
        .map((c) => c.dataset.scopeChip);

      activeMailSubject = `Project Inquiry from ${name}`;
      activeMailBody = `From: ${name} (${email})\nScope: ${activeScopes.join(', ') || 'General Inquiry'}\n\n${brief}`;
      activeMailText = `To: parthivp1403@gmail.com\nSubject: ${activeMailSubject}\n\n${activeMailBody}`;
      const mailtoHref = `mailto:parthivp1403@gmail.com?subject=${encodeURIComponent(activeMailSubject)}&body=${encodeURIComponent(activeMailBody)}`;
      const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=parthivp1403@gmail.com&su=${encodeURIComponent(activeMailSubject)}&body=${encodeURIComponent(activeMailBody)}`;
      const whatsappText = `Hi Parthiv! Inquiry from ${name} (${email})\nScope: ${activeScopes.join(', ') || 'Custom Build'}\n\n${brief}`;
      const whatsappHref = `https://wa.me/919104314103?text=${encodeURIComponent(whatsappText)}`;

      if (submitBtn) submitBtn.disabled = true;
      if (submitLabel) submitLabel.textContent = 'Dispatching Brief...';

      let deliveredDirectly = false;
      let statusNote = '';

      try {
        const apiRes = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            name,
            email,
            scope: activeScopes.join(' + ') || 'General Inquiry',
            message: brief,
            _honey: hpVal,
          }),
        });
        const apiData = await apiRes.json().catch(() => ({}));
        if (apiRes.ok && apiData.ok === true) {
          deliveredDirectly = true;
        }
      } catch {
        // Local Vite preview has no /api route; continue cleanly to FormSubmit
      }

      if (!deliveredDirectly) {
        try {
          const res = await fetch('https://formsubmit.co/ajax/parthivp1403@gmail.com', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({
              name,
              email,
              scope: activeScopes.join(' + ') || 'General Inquiry',
              message: brief,
              _subject: `Portfolio Inquiry — ${name}`,
              _template: 'table',
              _captcha: 'false',
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && (data.success === true || data.success === 'true')) {
            deliveredDirectly = true;
          } else if (data?.message) {
            statusNote = String(data.message);
          }
        } catch {
          statusNote = 'Direct relay unavailable on current network.';
        }
      }

      if (submitBtn) submitBtn.disabled = false;
      if (submitLabel) submitLabel.textContent = 'Send Build Brief';

      if (fieldsWrap && receiptEl) {
        fieldsWrap.hidden = true;
        receiptEl.hidden = false;

        let timeStr = 'LIVE IST';
        try {
          timeStr =
            new Intl.DateTimeFormat('en-IN', {
              timeZone: 'Asia/Kolkata',
              hour: '2-digit',
              minute: '2-digit',
              hour12: true,
            }).format(new Date()) + ' IST';
        } catch {
          // ignore
        }

        if (receiptTime) receiptTime.textContent = timeStr;
        if (receiptMailto) receiptMailto.setAttribute('href', mailtoHref);
        if (receiptGmail) receiptGmail.setAttribute('href', gmailHref);
        if (receiptWhatsapp) receiptWhatsapp.setAttribute('href', whatsappHref);
        if (receiptSummary) {
          receiptSummary.textContent = `FROM: ${name} (${email}) · SCOPE: ${activeScopes.join(' + ') || 'Custom Build'}`;
        }

        if (deliveredDirectly) {
          sfx.playChord();
          if (receiptPill) {
            receiptPill.textContent = 'BRIEF DELIVERED ✓';
            receiptPill.dataset.state = 'sent';
          }
          if (receiptTitle) receiptTitle.textContent = `Sent to Parthiv's inbox, ${name}.`;
          if (receiptCopy) {
            receiptCopy.textContent =
              'Your project inquiry has been delivered directly to parthivp1403@gmail.com. You can also connect via Gmail or WhatsApp below.';
          }
        } else {
          sfx.playTick(680);
          if (receiptPill) {
            receiptPill.textContent = '1-CLICK DIRECT DISPATCH ✓';
            receiptPill.dataset.state = 'handoff';
          }
          if (receiptTitle) receiptTitle.textContent = `Brief formatted cleanly for ${name}.`;
          if (receiptCopy) {
            const needsActivation = /activat/i.test(statusNote);
            receiptCopy.textContent = needsActivation
              ? 'Email relay needs domain activation first — tap "Send via Gmail Web" or "WhatsApp Direct" below to send this pre-filled brief in 1 second with zero friction.'
              : 'Tap "Send via Gmail Web" or "WhatsApp Direct" below to send your pre-filled brief straight to Parthiv immediately.';
          }
        }

        receiptEl.focus({ preventScroll: true });
        gsap.fromTo(receiptEl, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.38, ease: 'power2.out' });
      }
    });
  }
}

function initFooterCrazyDeck() {
  // 1. Cipher Scramble on Left CONNECT items
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*';
  document.querySelectorAll('[data-scramble]').forEach((item) => {
    const labelEl = item.querySelector('.cipher-label');
    const target = item.getAttribute('data-scramble') || '';
    if (!labelEl || !target) return;

    let timer = null;
    item.addEventListener('pointerenter', () => {
      clearInterval(timer);
      let frame = 0;
      timer = setInterval(() => {
        const nextStr = target
          .split('')
          .map((ch, idx) => {
            if (ch === ' ' || ch === '@' || ch === '.' || ch === '/') return ch;
            if (idx < frame / 2) return target[idx];
            return glyphs[Math.floor(Math.random() * glyphs.length)];
          })
          .join('');
        labelEl.textContent = nextStr;
        frame += 1;
        if (frame > target.length * 2 + 2) {
          clearInterval(timer);
          labelEl.textContent = target;
        }
      }, 24);
    });
  });

  // 2. Direct Email Copy on Footer Channel Row
  const footerCopyBtn = document.querySelector('[data-footer-copy]');
  const footerCopyLabel = document.querySelector('[data-footer-copy-label]');
  if (footerCopyBtn && footerCopyLabel) {
    footerCopyBtn.addEventListener('click', async () => {
      const email = footerCopyBtn.getAttribute('data-footer-copy') || '';
      try {
        await navigator.clipboard.writeText(email);
      } catch {
        // Fallback
      }
      footerCopyLabel.textContent = 'COPIED TO CLIPBOARD!';
      sfx.playChord();
      setTimeout(() => {
        footerCopyLabel.textContent = 'PARTHIVP1403@GMAIL.COM';
      }, 2200);
    });
  }

  // 3. Live Seconds IST Clock
  const clockEl = document.querySelector('[data-live-seconds]');
  if (clockEl) {
    const updateSecClock = () => {
      try {
        clockEl.textContent =
          new Intl.DateTimeFormat('en-IN', {
            timeZone: 'Asia/Kolkata',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
          }).format(new Date()) + ' IST';
      } catch {
        clockEl.textContent = 'LIVE IST';
      }
    };
    updateSecClock();
    setInterval(updateSecClock, 1000);
  }

  // 4. Live Telemetry HUD + Animated Waveform
  const footerEl = document.querySelector('[data-footer]');
  const waveCanvas = document.querySelector('[data-telemetry-wave]');
  const fpsEl = document.querySelector('[data-tele-fps]');
  const velEl = document.querySelector('[data-tele-vel]');
  const depthEl = document.querySelector('[data-tele-depth]');

  if (!footerEl || !waveCanvas) return;
  const ctx = waveCanvas.getContext('2d');
  if (!ctx) return;

  footerEl.addEventListener(
    'pointermove',
    (e) => {
      const rect = footerEl.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
      const py = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
      const dx = ((px - 50) / 50) * 4;
      const dy = ((py - 50) / 50) * 2.5;
      footerEl.style.setProperty('--footer-x', `${px.toFixed(1)}%`);
      footerEl.style.setProperty('--footer-dx', `${dx.toFixed(1)}px`);
      footerEl.style.setProperty('--footer-dy', `${dy.toFixed(1)}px`);
    },
    { passive: true }
  );

  let cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const bodyRo = new ResizeObserver(() => {
    cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  });
  bodyRo.observe(document.body);

  let energy = 0.2;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let lastTime = performance.now();
  let frames = 0;
  let fpsTimer = performance.now();
  let isFooterVisible = false;
  let rafId = null;

  window.addEventListener(
    'pointermove',
    (e) => {
      if (!isFooterVisible) return;
      const dist = Math.hypot(e.clientX - lastPointerX, e.clientY - lastPointerY);
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      const speed = Math.min(2400, Math.round(dist * 18));
      energy = Math.min(1.0, energy + dist * 0.012);
      if (velEl) velEl.textContent = String(speed);
    },
    { passive: true }
  );

  window.addEventListener(
    'scroll',
    () => {
      if (!isFooterVisible) return;
      energy = Math.min(1.0, energy + 0.15);
      if (depthEl) {
        const pct = Math.min(100, Math.round((window.scrollY / cachedMaxScroll) * 100));
        depthEl.textContent = `${pct}%`;
      }
    },
    { passive: true }
  );

  window.addEventListener('parthiv:telemetry-spike', () => {
    energy = 1.0;
  });

  function sizeWave() {
    const rect = waveCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    waveCanvas.width = Math.max(180, Math.round(rect.width * dpr));
    waveCanvas.height = Math.max(44, Math.round(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  const io = new IntersectionObserver(
    (entries) => {
      isFooterVisible = entries[0].isIntersecting;
      if (isFooterVisible) {
        sizeWave();
        frames = 0;
        fpsTimer = performance.now();
        if (fpsEl && fpsEl.textContent === '0') fpsEl.textContent = '60';
        if (!rafId) rafId = requestAnimationFrame(drawWave);
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
    { threshold: 0.02 }
  );
  io.observe(footerEl);
  window.addEventListener('resize', sizeWave, { passive: true });

  function drawWave(now) {
    rafId = null;
    if (!isFooterVisible) return;

    frames += 1;
    if (now - fpsTimer >= 500 && frames > 1) {
      const fps = Math.max(24, Math.min(144, Math.round((frames * 1000) / (now - fpsTimer))));
      if (fpsEl) fpsEl.textContent = String(fps);
      frames = 0;
      fpsTimer = now;
    }

    energy *= 0.94;
    if (energy < 0.14) energy = 0.14;
    if (velEl && now - lastTime > 120) {
      velEl.textContent = String(Math.round((energy - 0.14) * 900));
      lastTime = now;
    }

    const w = waveCanvas.clientWidth || 240;
    const h = waveCanvas.clientHeight || 48;
    ctx.clearRect(0, 0, w, h);

    const bars = 26;
    const gap = w / bars;
    for (let i = 0; i < bars; i++) {
      const wave = Math.abs(Math.sin(now * 0.004 + i * 0.45));
      const barH = Math.max(4, (wave * 0.55 + 0.2) * h * Math.min(1.15, energy + 0.35));
      const x = Math.round(i * gap + gap * 0.2);
      const y = Math.round(h - barH);
      ctx.fillStyle = energy > 0.42 && i % 2 === 0 ? '#ffd335' : '#fec504';
      ctx.globalAlpha = 0.4 + 0.45 * (barH / h);
      ctx.fillRect(x, y, Math.max(3, Math.round(gap * 0.55)), barH);
    }

    // Silk oscilloscope harmonic trace overlay
    ctx.beginPath();
    for (let px = 0; px <= w; px += 4) {
      const t = px / w;
      const py =
        h * 0.5 +
        Math.sin(t * Math.PI * 6 + now * 0.008) * (h * 0.24 * Math.min(1.3, energy + 0.3)) +
        Math.cos(t * Math.PI * 11 - now * 0.005) * (h * 0.1 * energy);
      if (px === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = '#f7f5ee';
    ctx.lineWidth = 1.25;
    ctx.globalAlpha = 0.72;
    ctx.stroke();

    rafId = requestAnimationFrame(drawWave);
  }
}
