import { initMenu } from './menu.js';
import { initRaceDay } from './raceday.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PROJECTS, whatsapp } from './projects-data.js';
import { initAfter } from './after.js';
import { getLenis, motionReduced } from './motion.js';
import { initClosing } from './closing.js';
import { initPost, sendLetter } from './post.js';
import { initSections } from './sections.js';
import { initKeyboard } from './keyboard.js';

let supportsDisplayTransition;

export function initInteractions() {
  initCustomCursor();
  initCardSheenAndMicro();
  initMagneticElements();
  initMenu();
  initRaceDay();
  initKeyboard();
  initProjectDialog();
  initSections();
  initContactSection();
  initPatanClock();
  initPost();
  initClosing();
  initAfter();
}

function initCustomCursor() {
  const cursor = document.querySelector('[data-cursor]');
  const orb = document.querySelector('[data-cursor-orb]');
  const label = document.querySelector('[data-cursor-label]');
  if (!cursor || !orb || !label) return;
  if (!window.matchMedia('(pointer: fine)').matches) return;

  const prefersReduced = () => motionReduced();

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
    const themeHost = target?.closest?.('[data-cursor-tone], [data-section-theme], footer');
    const tone = themeHost?.dataset.cursorTone || themeHost?.getAttribute('data-section-theme') || 'dark';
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

      xCursor(e.clientX);
      yCursor(e.clientY);
      xOrb(e.clientX);
      yOrb(e.clientY);
      updateCursorTone(e.target);

      // Dynamic velocity stretch on #C3 Difference Invert Orb (GSAP-composed, zero translate clobber)
      if (
        !prefersReduced() &&
        !cursor.classList.contains('is-active')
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
      if (!cursor.classList.contains('is-active')) {
        label.textContent = '';
      }
    });
  });

  document.querySelectorAll('h1, h2, .manifesto-text, .about-editorial-heading, .footer-center-type, .marquee-band').forEach((el) => {
    el.addEventListener('pointerenter', () => {
      if (!cursor.classList.contains('is-active')) {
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

function initCardSheenAndMicro() {
  if (!window.matchMedia('(pointer: fine)').matches) return;

  document
    .querySelectorAll('.skills-bento-card')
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

/**
 * 3-Photo Circular Swipe Deck in About:
 * - Card 0: Original Stipple As It Is
 * - Card 1: Vibrant Cartoon Pop-Art Portrait
 * - Card 2: Cyber Hologram Blueprint Matrix (swiping past Card 2 loops cleanly back to Card 0!)
 */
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
  const problemEl = dialog.querySelector('[data-dialog-problem]');
  const builtEl = dialog.querySelector('[data-dialog-built]');
  const pageEl = dialog.querySelector('[data-dialog-page]');
  const linkEl = dialog.querySelector('[data-dialog-link]');
  const stackEl = dialog.querySelector('[data-dialog-stack]');
  const closeBtn = dialog.querySelector('[data-dialog-close]');
  const prevBtn = dialog.querySelector('[data-dialog-prev]');
  const nextBtn = dialog.querySelector('[data-dialog-next]');

  let currentIdx = 0;

  function renderProject(index) {
    currentIdx = (index + PROJECTS.length) % PROJECTS.length;
    const p = PROJECTS[currentIdx];

    if (titleEl) titleEl.textContent = p.title;
    if (categoryEl) categoryEl.textContent = p.kind;
    if (summaryEl) summaryEl.textContent = p.line;
    const scene = document.querySelector(`[data-case="${p.id}"] .case-scene`);
    if (visualArtEl && scene) {
      // Same picture as the card, without the inline styles left by its scroll animation
      const copy = scene.cloneNode(true);
      copy.querySelectorAll('[style]').forEach((el) => el.removeAttribute('style'));
      visualArtEl.replaceChildren(copy);
      visualEl.setAttribute('data-tone', scene.closest('[data-tone]').dataset.tone);
    }
    problemEl.textContent = p.problem;
    builtEl.replaceChildren(...p.built.map((text) => Object.assign(document.createElement('li'), { textContent: text })));
    pageEl.href = `/work/${p.slug}/`;
    linkEl.hidden = !p.link;
    if (p.link) linkEl.href = p.link;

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
      renderProject(currentIdx - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      renderProject(currentIdx + 1);
    }
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      closeTopLayer(dialog);
    }
  });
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
        chip.setAttribute('aria-pressed', String(chip.classList.contains('is-active')));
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
      copyBadge.textContent = 'Copied';
      if (copyLive) copyLive.textContent = `Copied ${email} to clipboard.`;
      setTimeout(() => {
        copyBadge.textContent = 'Copy';
      }, 2200);
    });
  }

  const form = document.querySelector('[data-contact-form]');
  const fieldsWrap = document.querySelector('[data-contact-fields]');
  const submitBtn = document.querySelector('[data-submit-btn]');
  const submitLabel = document.querySelector('[data-submit-label]');
  // WhatsApp takes along what is already written in the letter
  const chat = document.querySelector('[data-say-wa]');
  chat?.addEventListener('click', () => {
    const value = (id) => form.querySelector(id)?.value.trim() || '';
    const needs = Array.from(form.querySelectorAll('.scope-chip.is-active'), (c) => c.textContent).join(', ');
    chat.href = whatsapp(`Hi Parthiv${value('#contact-name') ? `, I'm ${value('#contact-name')}` : ''}. I need ${needs || '...'}.${value('#contact-brief') ? ` The idea is ${value('#contact-brief')}` : ''}`);
  });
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
      receiptCopyBtn.textContent = 'Copied';
      setTimeout(() => {
        receiptCopyBtn.textContent = 'Copy text';
      }, 2200);
    });

    receiptResetBtn?.addEventListener('click', () => {
      if (receiptEl) receiptEl.hidden = true;
      if (fieldsWrap) fieldsWrap.hidden = false;
      ScrollTrigger.refresh();
      form.reset();
      inputs.forEach((el) => {
        flagged.delete(el);
        announced.delete(el);
        el.setAttribute('aria-invalid', 'false');
        el.classList.remove('is-field-error');
        linkFieldError(el, false);
      });
      scopeChips.forEach((c) => {
        c.classList.remove('is-active');
        c.setAttribute('aria-pressed', 'false');
      });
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
        feedback.textContent = 'Almost. Fill in the marked parts first.';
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
      if (submitLabel) submitLabel.textContent = 'Sending';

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

      // Really sent: the letter folds into a plane and flies off
      if (deliveredDirectly) {
        document.activeElement?.blur();
        await sendLetter({ name, needs: scopeChips.filter((c) => c.classList.contains('is-active')).map((c) => c.textContent).join(', '), idea: brief, email }).catch(() => {});
      }

      if (submitBtn) submitBtn.disabled = false;
      if (submitLabel) submitLabel.textContent = 'Send it';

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
          receiptSummary.textContent = `${name}, ${email}${activeScopes.length ? `. Needs: ${activeScopes.join(', ')}` : ''}`;
        }

        if (deliveredDirectly) {
          if (receiptPill) {
            receiptPill.textContent = 'Sent';
            receiptPill.dataset.state = 'sent';
            receiptEl.classList.toggle('is-sent', true);
          }
          if (receiptTitle) receiptTitle.textContent = `Got it, ${name}.`;
          if (receiptCopy) {
            receiptCopy.textContent =
              'Your idea is in my inbox. I will write back to the email you gave me.';
          }
        } else {
          if (receiptPill) {
            receiptPill.textContent = 'One more tap';
            receiptPill.dataset.state = 'handoff';
            receiptEl.classList.toggle('is-sent', false);
          }
          if (receiptTitle) receiptTitle.textContent = `Your message is ready, ${name}.`;
          if (receiptCopy) {
            receiptCopy.textContent = 'The automatic mail did not go through. Pick Gmail or WhatsApp below, your text is already filled in.';
          }
        }

        ScrollTrigger.refresh(); // the letter is shorter now, everything below moved
        receiptEl.focus({ preventScroll: true });
        getLenis()?.scrollTo(receiptEl, { offset: -120, duration: 0.8 });
        gsap.fromTo(receiptEl, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.38, ease: 'power2.out' });
      }
    });
  }
}

function initPatanClock() {
  const clock = document.querySelector('[data-live-seconds]');
  if (!clock) return;
  const format = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const tick = () => {
    clock.textContent = format.format(new Date());
  };
  tick();
  setInterval(tick, 1000);
}
