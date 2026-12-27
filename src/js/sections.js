import gsap from 'gsap';
import { motionReduced } from './motion.js';
import { follow } from './quality.js';

/*
 * The hands-on parts of Philosophy and What I do.
 * initSections: things people press. They work with motion on or off.
 * initSectionMotion: scroll choreography, skipped when motion is off.
 */

const fine = () => window.matchMedia('(pointer: fine)').matches;

/* PHILOSOPHY -------------------------------------------------------------- */

// The same line twice: as a tangle and pulled straight
const POINTS = 110;
function tanglePath(p) {
  let d = '';
  let px = 0;
  let py = 0;
  for (let i = 0; i < POINTS; i += 1) {
    const t = i / (POINTS - 1);
    const hold = Math.sin(Math.PI * t) ** 0.45; // the ends stay put
    const k = hold * (1 - p);
    const lx = 24 + 352 * t;
    const tx = 200 + 128 * Math.sin(t * 27 + 0.6) + 38 * Math.sin(t * 61);
    const ty = 110 + 78 * Math.cos(t * 33) * Math.cos(t * 7.1);
    const x = lx + (tx - lx) * k;
    const y = 110 + (ty - 110) * k;
    d += i === 0 ? `M${x.toFixed(1)} ${y.toFixed(1)}` : `Q${px.toFixed(1)} ${py.toFixed(1)} ${((px + x) / 2).toFixed(1)} ${((py + y) / 2).toFixed(1)}`;
    px = x;
    py = y;
  }
  return `${d}L${px.toFixed(1)} ${py.toFixed(1)}`;
}

function initTangle() {
  const path = document.querySelector('[data-tangle]');
  if (!path) return null;
  const set = (p) => path.setAttribute('d', tanglePath(p));
  document.querySelector('[data-tangle-a]').setAttribute('transform', 'translate(24 110)');
  document.querySelector('[data-tangle-b]').setAttribute('transform', 'translate(376 110)');
  set(1);
  return set;
}

function initFastButton() {
  const btn = document.querySelector('[data-fast]');
  if (!btn) return;
  const value = btn.querySelector('[data-fast-value]');
  const note = document.querySelector('[data-fast-note]');
  btn.addEventListener('pointerdown', (e) => {
    // Real number: from the finger touching the glass to the next painted frame
    requestAnimationFrame(() => {
      const ms = Math.max(1, Math.round(performance.now() - e.timeStamp));
      value.textContent = `${ms} ms`;
      note.textContent = ms < 100 ? 'Faster than you can blink' : 'Your device is busy. Try again';
    });
  });
}

function initAliveBall() {
  const box = document.querySelector('[data-alive]');
  const ball = box?.querySelector('[data-alive-ball]');
  if (!ball || motionReduced()) return;
  const eyes = ball.querySelectorAll('i');
  const x = gsap.quickTo(ball, 'x', { duration: 0.9, ease: 'elastic.out(1, 0.45)' });
  const y = gsap.quickTo(ball, 'y', { duration: 0.9, ease: 'elastic.out(1, 0.45)' });
  const look = (dx, dy) => gsap.to(eyes, { x: dx, y: dy, duration: 0.25, overwrite: 'auto' });

  if (fine()) {
    // Watches the pointer anywhere in the section, comes over when it gets close
    box.closest('.promises').addEventListener(
      'pointermove',
      (e) => {
        const r = box.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const d = Math.hypot(dx, dy) || 1;
        look((dx / d) * 9, (dy / d) * 9);
        const inside = Math.abs(dx) < r.width / 2 && Math.abs(dy) < r.height / 2;
        x(inside ? dx * 0.72 : 0);
        y(inside ? dy * 0.72 : 0);
      },
      { passive: true }
    );
  } else {
    gsap.to(ball, { y: -26, duration: 0.5, yoyo: true, repeat: -1, ease: 'power2.out' });
  }
  box.addEventListener('pointerdown', () => gsap.fromTo(ball, { scaleX: 1.35, scaleY: 0.65 }, { scaleX: 1, scaleY: 1, duration: 1, ease: 'elastic.out(1.1, 0.3)' }));
  gsap.to(eyes, { scaleY: 0.1, duration: 0.07, yoyo: true, repeat: 1, repeatDelay: 0.04, delay: 2, onComplete() { this.delay(1.6 + Math.random() * 3).restart(true); } });
}

/* WHAT I DO: the things to play with behind the doors ------------------------------------ */

function initToys() {
  const row = document.querySelector('[data-wd-row]');
  if (!row) return;
  // Software: switches
  const note = row.querySelector('[data-tasks-note]');
  const switches = Array.from(row.querySelectorAll('[data-tasks] [role="switch"]'));
  switches.forEach((sw) =>
    sw.addEventListener('click', () => {
      sw.setAttribute('aria-checked', String(sw.getAttribute('aria-checked') !== 'true'));
      const left = switches.filter((s) => s.getAttribute('aria-checked') !== 'true').length;
      note.textContent = left === 0 ? 'All running. Go home early.' : left === 1 ? 'One left. Switch it on.' : `${['', '', 'Two', 'Three', 'Four'][left]} left. Switch them on.`;
    })
  );

  // AI: a small scripted chat
  const bot = row.querySelector('[data-bot]');
  const log = bot.querySelector('[data-bot-log]');
  const replies = {
    'Can I come tomorrow evening?': 'Yes. 5:30 or 6:15 are free. I am holding 5:30 for you.',
    'When are you open?': 'Monday to Saturday, 9:30 to 1:30 and 4:30 to 8.',
    'My tooth hurts a lot': 'That sounds urgent. I am asking reception to call you right now.',
  };
  let timer;
  const say = (text, cls) => {
    const p = document.createElement('p');
    p.className = cls;
    p.textContent = text;
    log.append(p);
    if (!motionReduced()) gsap.from(p, { scale: 0.7, opacity: 0, y: 14, duration: 0.4, ease: 'back.out(1.8)', transformOrigin: cls === 'bot-me' ? '100% 100%' : '0 100%' });
    while (log.children.length > 5) log.firstElementChild.remove();
    return p;
  };
  bot.querySelectorAll('[data-bot-ask]').forEach((btn) =>
    btn.addEventListener('click', () => {
      clearTimeout(timer);
      log.querySelectorAll('.is-typing').forEach((n) => n.remove());
      say(btn.dataset.botAsk, 'bot-me');
      const dots = say('', 'bot-msg is-typing');
      dots.innerHTML = '<i></i><i></i><i></i>';
      timer = setTimeout(() => {
        dots.remove();
        say(replies[btn.dataset.botAsk], 'bot-msg');
      }, 900);
    })
  );

  // Brand: one word, many faces
  const mark = row.querySelector('[data-brand-mark]');
  const word = row.querySelector('[data-brand-word]');
  const input = row.querySelector('[data-brand-input]');
  let look = 0;
  const LOOKS = 7;
  const paint = () => {
    const text = input.value.trim() || 'Yours';
    word.textContent = text;
    mark.dataset.look = String(look);
    mark.style.setProperty('--len', String(Math.max(3, text.length)));
  };
  input.addEventListener('input', paint);
  row.querySelector('[data-brand-next]').addEventListener('click', () => {
    look = (look + 1) % LOOKS;
    paint();
    if (!motionReduced()) gsap.fromTo(word, { yPercent: 60, rotate: 6, opacity: 0 }, { yPercent: 0, rotate: 0, opacity: 1, duration: 0.5, ease: 'back.out(1.6)', clearProps: 'transform' });
  });
  paint();
}

let setTangle = null;

export function initSections() {
  setTangle = initTangle();
  initFastButton();
  initAliveBall();
  initToys();
  if (!motionReduced()) setTangle?.(0);
}

/* SCROLL ------------------------------------------------------------------- */

export function initSectionMotion() {
  const scrub = (trigger, start, end, s = follow) => ({ trigger, start, end, scrub: s });

  // Approach begins with a sentence that lights up word by word, the two pictures pop in on their word
  const belief = document.querySelector('.belief');
  if (belief) {
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: scrub(belief, 'top 82%', 'bottom 52%') });
    belief.querySelectorAll('[data-lit], [data-pill]').forEach((el, i) => {
      if (el.matches('[data-pill]')) tl.fromTo(el, { scaleX: 0, opacity: 0 }, { scaleX: 1, opacity: 1, duration: 1.4, ease: 'back.out(1.7)' }, i);
      else tl.fromTo(el, { opacity: 0.13 }, { opacity: 1, duration: 1.2 }, i);
    });
    tl.fromTo('[data-scribble]', { strokeDashoffset: 1 }, { strokeDashoffset: 0, autoRound: false, duration: 4 }, 2.4).fromTo('[data-pill-knob]', { xPercent: 0 }, { xPercent: 112, duration: 1.6, ease: 'power2.inOut' }, 9);
  }

  if (document.querySelector('.promises')) {
    const line = { p: 0 };
    gsap.to(line, { p: 1, ease: 'power1.inOut', onUpdate: () => setTangle?.(line.p), scrollTrigger: scrub('.promises', 'top 74%', 'top 22%', 0.5) });
    gsap.from('.promise', { y: 70, duration: 0.9, stagger: 0.12, ease: 'power3.out', clearProps: 'transform', scrollTrigger: { trigger: '.promises', start: 'top 86%', toggleActions: 'play none none reverse' } });
  }

  // Contact: the sentence is said line by line
  gsap.from('.say-text > p', { y: 60, opacity: 0, duration: 0.9, stagger: 0.16, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.say-text', start: 'top 82%', toggleActions: 'play none none reverse' } });
}
