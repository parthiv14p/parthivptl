import gsap from 'gsap';
import { PROJECTS } from './projects-data.js';
import { sfx } from './sfx.js';
import { getLenis } from './motion.js';

let supportsDisplayTransition;

export function initInteractions() {
  initCustomCursor();
  initMagneticElements();
  initRoleFlipper();
  initStudioControlsAndCommandDeck();
  initAboutSwipeDeck();
  initAboutTabs();
  initCapabilityQuad();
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
  const label = document.querySelector('[data-cursor-label]');
  if (!cursor || !label) return;
  if (!window.matchMedia('(pointer: fine)').matches) return;

  gsap.set(cursor, { xPercent: -50, yPercent: -50, x: -100, y: -100 });
  const xTo = gsap.quickTo(cursor, 'x', { duration: 0.2, ease: 'power3.out' });
  const yTo = gsap.quickTo(cursor, 'y', { duration: 0.2, ease: 'power3.out' });

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || window.innerWidth < 832) {
      cursor.classList.remove('is-visible');
      return;
    }
    cursor.classList.add('is-visible');
    xTo(e.clientX);
    yTo(e.clientY);
  });

  document.addEventListener('pointerleave', () => {
    cursor.classList.remove('is-visible');
  });

  document.querySelectorAll('[data-cursor-text]').forEach((el) => {
    el.addEventListener('pointerenter', () => {
      label.textContent = el.getAttribute('data-cursor-text') || '';
      cursor.classList.add('is-active');
    });
    el.addEventListener('pointerleave', () => {
      cursor.classList.remove('is-active');
      label.textContent = '';
    });
  });

  document.querySelectorAll('a, button').forEach((el) => {
    if (el.hasAttribute('data-cursor-text')) return;
    el.addEventListener('pointerenter', () => cursor.classList.add('is-link'));
    el.addEventListener('pointerleave', () => cursor.classList.remove('is-link'));
  });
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

function initRoleFlipper() {
  const btn = document.querySelector('[data-role-flipper]');
  const textEl = document.querySelector('[data-role-text]');
  if (!btn || !textEl) return;

  const roles = [
    'CREATIVE DEVELOPER · PRODUCT BUILDER',
    '3D WEBSITES & INTERACTIVE EXPERIENCES',
    'AI APPS & WORKFLOW AUTOMATION',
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

  function triggerOverdrive() {
    sfx.playChord();
    window.dispatchEvent(new CustomEvent('parthiv:telemetry-spike'));
    const anchor = document.querySelector('.brand-mark') || document.body;
    spawnSparkBurst(anchor, 28);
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
      .querySelectorAll('.nav-link, .cap-track-row, .project-tile-btn, .stack-pill, .approach-step-row, .scope-chip, .cipher-link, .btn-primary, .btn-ghost')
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
        } else if (action === 'overdrive') {
          triggerOverdrive();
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

function initAboutSwipeDeck() {
  const viewport = document.querySelector('[data-deck-viewport]');
  const cards = Array.from(document.querySelectorAll('[data-deck-card]'));
  const labelEl = document.querySelector('[data-edition-label]');
  const prevBtn = document.querySelector('[data-carousel-prev]');
  const nextBtn = document.querySelector('[data-carousel-next]');
  const dots = Array.from(document.querySelectorAll('[data-carousel-dot]'));

  if (!viewport || cards.length < 3) return;

  const labels = [
    '01 / 03 // ORIGINAL PORTRAIT',
    '02 / 03 // CARTOON EDITION',
    '03 / 03 // CYBER HOLOGRAM',
  ];

  let activeIdx = 0;
  let isHovered = false;
  let isDragging = false;
  let hasHorizontalIntent = false;
  let startX = 0;
  let startY = 0;
  let dragDelta = 0;
  let movedY = 0;

  function layoutDeck(animate = true) {
    const total = cards.length;
    cards.forEach((card, idx) => {
      const offset = (idx - activeIdx + total) % total;
      const zIndex = total - offset;
      let targetProps;

      if (offset === 0) {
        targetProps = {
          x: 0,
          y: 0,
          scale: 1,
          rotation: 0,
          opacity: 1,
          zIndex,
        };
      } else if (offset === 1) {
        targetProps = {
          x: isHovered ? 24 : 14,
          y: isHovered ? 10 : 8,
          scale: 0.94,
          rotation: isHovered ? 5 : 2.5,
          opacity: 0.94,
          zIndex,
        };
      } else {
        targetProps = {
          x: isHovered ? -22 : -12,
          y: isHovered ? 16 : 14,
          scale: 0.89,
          rotation: isHovered ? -4.5 : -2.2,
          opacity: 0.84,
          zIndex,
        };
      }

      card.classList.toggle('is-front', offset === 0);
      if (animate) {
        gsap.to(card, { ...targetProps, duration: 0.48, ease: 'power3.out', overwrite: 'auto' });
      } else {
        gsap.set(card, targetProps);
      }
    });

    if (labelEl) labelEl.textContent = labels[activeIdx];
    dots.forEach((dot, idx) => {
      const active = idx === activeIdx;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-pressed', String(active));
    });
  }

  function stepDeck(dir) {
    const outgoing = cards[activeIdx];
    const total = cards.length;
    const nextIdx = (activeIdx + dir + total) % total;
    sfx.playSwipe();

    gsap.to(outgoing, {
      x: dir * 240,
      y: -18,
      rotation: dir * 14,
      opacity: 0.1,
      duration: 0.26,
      ease: 'power2.in',
      onComplete: () => {
        activeIdx = nextIdx;
        layoutDeck(true);
      },
    });
  }

  layoutDeck(false);

  prevBtn?.addEventListener('click', () => stepDeck(-1));
  nextBtn?.addEventListener('click', () => stepDeck(1));
  dots.forEach((dot, idx) => {
    dot.addEventListener('click', () => {
      if (idx === activeIdx) return;
      activeIdx = idx;
      layoutDeck(true);
    });
  });

  viewport.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    isDragging = true;
    hasHorizontalIntent = e.pointerType === 'mouse';
    startX = e.clientX;
    startY = e.clientY;
    dragDelta = 0;
    movedY = 0;
    if (e.pointerType === 'mouse') {
      viewport.setPointerCapture(e.pointerId);
    }
  });

  viewport.addEventListener(
    'pointermove',
    (e) => {
      const topCard = cards[activeIdx];
      if (isDragging) {
        dragDelta = e.clientX - startX;
        movedY = Math.max(movedY, Math.abs(e.clientY - startY));
        if (!hasHorizontalIntent && Math.abs(dragDelta) > 10 && Math.abs(dragDelta) > movedY) {
          hasHorizontalIntent = true;
          try {
            viewport.setPointerCapture(e.pointerId);
          } catch {
            // ignore synthetic capture failure
          }
        }
        if (hasHorizontalIntent) {
          gsap.set(topCard, {
            x: dragDelta,
            rotation: dragDelta * 0.045,
            rotationY: 0,
            rotationX: 0,
          });
        }
        return;
      }

      if (window.matchMedia('(pointer: fine)').matches) {
        const rect = viewport.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        viewport.style.setProperty('--mx', `${((nx + 0.5) * 100).toFixed(1)}%`);
        viewport.style.setProperty('--my', `${((ny + 0.5) * 100).toFixed(1)}%`);
        gsap.to(topCard, {
          rotationY: nx * 12,
          rotationX: -ny * 10,
          duration: 0.35,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      }
    },
    { passive: true }
  );

  const endDrag = () => {
    if (!isDragging) return;
    isDragging = false;
    if (Math.abs(dragDelta) > 42 && hasHorizontalIntent) {
      stepDeck(dragDelta < 0 ? 1 : -1);
    } else if (Math.abs(dragDelta) < 8 && movedY < 10) {
      stepDeck(1);
    } else {
      layoutDeck(true);
    }
    dragDelta = 0;
    movedY = 0;
    hasHorizontalIntent = false;
  };

  viewport.addEventListener('pointerup', endDrag);
  viewport.addEventListener('pointercancel', endDrag);

  viewport.addEventListener('pointerenter', () => {
    isHovered = true;
    if (!isDragging) layoutDeck(true);
  });

  viewport.addEventListener('pointerleave', () => {
    isHovered = false;
    if (!isDragging) {
      gsap.to(cards[activeIdx], { rotationX: 0, rotationY: 0, duration: 0.4, ease: 'power3.out' });
      layoutDeck(true);
    }
  });
}

function initAboutTabs() {
  const tabs = Array.from(document.querySelectorAll('[data-story-tab]'));
  const panels = Array.from(document.querySelectorAll('.story-panel'));
  if (!tabs.length) return;

  function activateTab(nextTab) {
    tabs.forEach((tab) => {
      const selected = tab === nextTab;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      tab.classList.toggle('active', selected);
    });

    const targetId = nextTab.getAttribute('aria-controls');
    panels.forEach((panel) => {
      const isMatch = panel.id === targetId;
      panel.hidden = !isMatch;
      panel.classList.toggle('is-active', isMatch);
      if (isMatch) {
        gsap.fromTo(panel, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.38, ease: 'power2.out' });
      }
    });
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => activateTab(tab));

    tab.addEventListener('keydown', (e) => {
      let nextIdx = idx;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = tabs.length - 1;
      else return;

      e.preventDefault();
      tabs[nextIdx].focus();
      activateTab(tabs[nextIdx]);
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

function initWorkFiltersAndPreview() {
  const filterBtns = Array.from(document.querySelectorAll('[data-filter]'));
  const items = Array.from(document.querySelectorAll('.project-tile'));
  if (!filterBtns.length || !items.length) return;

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
        gsap.fromTo(
          visibleItems,
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.34, stagger: 0.04, ease: 'power2.out', clearProps: 'transform' }
        );
      }
    });
  });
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
  const needleEl = deck.querySelector('[data-approach-needle]');
  const numEl = deck.querySelector('[data-approach-num]');
  const verbEl = deck.querySelector('[data-approach-verb]');
  const badgeEl = deck.querySelector('[data-approach-badge]');
  const tagEl = deck.querySelector('[data-approach-tag]');
  const descEl = deck.querySelector('[data-approach-desc]');
  if (!buttons.length) return;

  const steps = [
    {
      num: '01',
      verb: 'Understand.',
      deg: 0,
      badge: '01 / 05 — DISCOVER',
      tag: 'Problem Map',
      desc: 'Before touching code or pixels, I unpack business goals, user bottlenecks, and operational constraints so we solve the real underlying challenge.',
    },
    {
      num: '02',
      verb: 'Architect.',
      deg: 72,
      badge: '02 / 05 — STRATEGIZE',
      tag: 'System Blueprint',
      desc: 'Define the product structure, database schema, automation touchpoints, and focused technology roadmap tailored cleanly to the idea.',
    },
    {
      num: '03',
      verb: 'Sculpt.',
      deg: 144,
      badge: '03 / 05 — DESIGN',
      tag: 'Visual & UI System',
      desc: 'Craft cohesive visual identity, typography hierarchy, tactile UI interfaces, and intentional motion flow so every screen feels memorable.',
    },
    {
      num: '04',
      verb: 'Engineer.',
      deg: 216,
      badge: '04 / 05 — DEVELOP',
      tag: 'Production Build',
      desc: 'Engineer fast frontends, Flask/Python APIs, databases, interactive 3D scenes, and AI integrations while refining every micro-detail.',
    },
    {
      num: '05',
      verb: 'Launch.',
      deg: 288,
      badge: '05 / 05 — DELIVER',
      tag: 'Deploy & Iterate',
      desc: 'Deploy a reliable, production-ready solution, validate real-world speed and clarity, and iterate smoothly as business needs grow.',
    },
  ];

  function activateStep(idx) {
    const step = steps[idx] || steps[0];
    buttons.forEach((btn, i) => {
      const active = i === idx;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    if (needleEl) needleEl.style.transform = `rotate(${step.deg}deg)`;
    if (numEl) numEl.textContent = step.num;
    if (verbEl) verbEl.textContent = step.verb;
    if (badgeEl) badgeEl.textContent = step.badge;
    if (tagEl) tagEl.textContent = step.tag;
    if (descEl) descEl.textContent = step.desc;
  }

  activateStep(0);

  buttons.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      sfx.playTick(520 + idx * 65);
      activateStep(idx);
    });
    btn.addEventListener('pointerenter', () => {
      if (!btn.classList.contains('is-active')) {
        sfx.playHover();
        activateStep(idx);
      }
    });
    btn.addEventListener('keydown', (e) => {
      let nextIdx = idx;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') nextIdx = (idx + 1) % buttons.length;
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') nextIdx = (idx - 1 + buttons.length) % buttons.length;
      else return;
      e.preventDefault();
      buttons[nextIdx].focus();
      sfx.playTick(520 + nextIdx * 65);
      activateStep(nextIdx);
    });
  });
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
    triggerBurst();
  }

  function triggerBurst() {
    sfx.playChord();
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

  function applyPointerFrame() {
    movePending = false;
    if (!isActive || !letters.length) return;

    const centers = letters.map((letter) => {
      const r = letter.getBoundingClientRect();
      return { cx: r.left + r.width * 0.5, cy: r.top + r.height * 0.5 };
    });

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
  const feedback = document.querySelector('[data-form-feedback]');
  if (form && feedback) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        feedback.textContent = 'Please fill in your name, valid email, and brief.';
        gsap.fromTo(form, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1, 0.35)' });
        return;
      }

      const name = form.querySelector('#contact-name')?.value?.trim() || 'there';
      const email = form.querySelector('#contact-email')?.value?.trim() || '';
      const brief = form.querySelector('#contact-brief')?.value?.trim() || '';

      const mailSubject = `Project Inquiry from ${name}`;
      const mailBody = `From: ${name} (${email})\n\n${brief}`;
      const mailtoHref = `mailto:parthivp1403@gmail.com?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(mailBody)}`;
      feedback.innerHTML = '';
      const msg = document.createTextNode(`Thanks, ${name}! Brief ready — `);
      const mailLink = document.createElement('a');
      mailLink.href = mailtoHref;
      mailLink.textContent = 'open in your email app';
      mailLink.style.textDecoration = 'underline';

      const sep = document.createTextNode(' or ');
      const copyBriefBtn = document.createElement('button');
      copyBriefBtn.type = 'button';
      copyBriefBtn.textContent = 'copy brief + parthivp1403@gmail.com';
      copyBriefBtn.style.cssText = 'color:inherit;font:inherit;text-decoration:underline;cursor:pointer;';
      copyBriefBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(`To: parthivp1403@gmail.com\nSubject: ${mailSubject}\n\n${mailBody}`);
        } catch {
          // Clipboard fallback
        }
        copyBriefBtn.textContent = 'Copied brief & email!';
        sfx.playTick(760);
      });

      feedback.append(msg, mailLink, sep, copyBriefBtn, document.createTextNode('.'));

      form.reset();
      scopeChips.forEach((c) => c.classList.remove('is-active'));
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

  // 2. Stipple Spark Burst on Footer Copy & Center Ignite Button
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
      spawnSparkBurst(footerCopyBtn, 16);
      setTimeout(() => {
        footerCopyLabel.textContent = 'PARTHIVP1403@GMAIL.COM';
      }, 2200);
    });
  }

  const centerSparkBtn = document.querySelector('[data-footer-burst]');
  if (centerSparkBtn) {
    centerSparkBtn.addEventListener('click', () => {
      sfx.playChord();
      window.dispatchEvent(new CustomEvent('parthiv:telemetry-spike'));
      spawnSparkBurst(centerSparkBtn, 28);
      gsap.fromTo(
        '.footer-center-type .k-char',
        { y: -12, color: '#fec504' },
        { y: 0, color: '', duration: 0.65, stagger: 0.025, ease: 'elastic.out(1, 0.4)', clearProps: 'color,transform' }
      );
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
      footerEl.style.setProperty('--footer-x', `${px.toFixed(1)}%`);
    },
    { passive: true }
  );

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
      const dist = Math.hypot(e.clientX - lastPointerX, e.clientY - lastPointerY);
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      const speed = Math.min(2400, Math.round(dist * 18));
      energy = Math.min(1.0, energy + dist * 0.012);
      if (velEl && isFooterVisible) velEl.textContent = String(speed);
    },
    { passive: true }
  );

  window.addEventListener(
    'scroll',
    () => {
      energy = Math.min(1.0, energy + 0.15);
      if (depthEl) {
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const pct = Math.min(100, Math.round((window.scrollY / max) * 100));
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
    if (now - fpsTimer >= 500) {
      const fps = Math.min(144, Math.round((frames * 1000) / (now - fpsTimer)));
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

function spawnSparkBurst(anchorEl, count = 16) {
  const rect = anchorEl.getBoundingClientRect();
  const cx = rect.left + rect.width * 0.5;
  const cy = rect.top + rect.height / 2;

  for (let i = 0; i < count; i++) {
    const px = document.createElement('span');
    px.className = 'burst-pixel';
    px.style.left = `${cx}px`;
    px.style.top = `${cy}px`;
    document.body.appendChild(px);

    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
    const dist = 42 + Math.random() * 78;
    gsap.to(px, {
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist - 18,
      opacity: 0,
      scale: 0.3,
      duration: 0.72,
      ease: 'power3.out',
      onComplete: () => px.remove(),
    });
  }
}
