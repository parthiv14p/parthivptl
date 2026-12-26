import gsap from 'gsap';
import { dpr as sharp, phone } from './quality.js';
import { drawing, inkLength, keepDrawing, resample } from './drawing.js';
import { heroEntrance, restHero, view } from './hero.js';
import { motionReduced } from './motion.js';
import { OUTLINE, PHOTO } from './outline.js';

const SEEN = 'parthiv-seen';
const PAPER = '#0d0d0e';
const INK = '#fec504';
const COUNT = OUTLINE.length / 2;

/*
 * How the 3D pair has to stand to sit exactly on his face in the hero portrait:
 * solved from the corners, bridge and arm of the glasses in the 1024x1536 picture.
 */
const FACE = { x: 545, y: 296, size: 84, rx: -0.1, ry: -0.351, rz: -0.16 };

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp = (v) => Math.min(1, Math.max(0, v));
const inOut = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);

let blank = null; // a clean copy of the first screen, for "Draw again"

let onOpen = () => {};
let onShut = () => {};
let booted = () => {};
const page = new Promise((r) => { booted = r; });

/**
 * FIRST SCREEN: "Draw me your idea." While the page loads the visitor draws, and that line
 * becomes Parthiv's outline. 3D glasses land on it, the drawing of him is finished, and then the
 * yellow comes in and he is real (hero.js). The paper and the black side of the hero are the same black.
 * Nobody draws? Then the line draws itself. The drawing ends up on his bag (portrait.js).
 * Called before anything else (main.js). Returns false when there is no paper, 'back' on a reload.
 */
export function openPaper() {
  const root = document.querySelector('[data-preloader]');
  if (!root || motionReduced()) return false;
  blank = root.cloneNode(true);

  let returning = false;
  try {
    returning = sessionStorage.getItem(SEEN) === '1';
    sessionStorage.setItem(SEEN, '1');
  } catch {
    // treat as a first visit
  }
  view.covered = true;
  const back = returning || window.location.hash.length > 1;
  play(root, { finish: () => {
    document.documentElement.classList.remove('is-preloading', 'is-arriving');
    onOpen();
    window.dispatchEvent(new Event('parthiv:arrived'));
  }, returning, first: true });
  return back ? 'back' : 'new';
}

/** The page is ready behind the paper (motion.js). */
export function runPreloader(reveal, close) {
  onOpen = reveal;
  onShut = close;
  if (blank) {
    booted();
    return;
  }
  document.documentElement.classList.remove('is-preloading', 'is-arriving');
  onOpen();
  document.querySelector('[data-preloader]')?.remove();
}

/** "Draw again" in the hero. */
export function drawAgain() {
  if (!blank || document.querySelector('[data-preloader]')) return;
  const root = blank.cloneNode(true);
  document.body.append(root);
  document.documentElement.classList.add('is-preloading');
  onShut();
  play(root, {
    first: false,
    finish: () => {
      document.documentElement.classList.remove('is-preloading');
      onOpen();
      document.querySelector('[data-draw-again]')?.focus({ preventScroll: true });
    },
  });
}

function play(root, { finish, returning = false, first }) {
  const canvas = root.querySelector('[data-draw]');
  const ctx = canvas.getContext('2d');
  const text = root.querySelector('[data-draw-text]');
  const go = root.querySelector('[data-draw-go]');
  const skip = root.querySelector('[data-draw-skip]');
  const box = () => document.querySelector('.hz-him-in').getBoundingClientRect();
  const portrait = document.querySelector('.hero-portrait-img');
  const ready = Promise.all([page, Promise.race([Promise.all([document.fonts?.ready, portrait?.decode?.().catch(() => {})]), wait(5000)])]);
  const libs = page.then(() => Promise.race([Promise.all([import('./glasses3d.js'), import('./stage3d.js')]), wait(6000)])).catch(() => null);

  /* The paper, the line on it and the round hole he appears through */
  const s = { w: 1, h: 1, hole: first ? 0 : 1, line: 1, morph: 0, jolt: 0, self: 0, dot: 0 };
  let strokes = [];
  let from = null; // the drawing as COUNT points, once it starts to change
  let to = null;
  let face = { x: 0, y: 0 };
  let selfDrawn = null;
  const resize = () => {
    const dpr = sharp(2);
    s.w = root.clientWidth;
    s.h = root.clientHeight;
    canvas.width = Math.round(s.w * dpr);
    canvas.height = Math.round(s.h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const b = box();
    face = { x: b.left + (FACE.x / PHOTO.w) * b.width, y: b.top + (FACE.y / PHOTO.h) * b.height };
  };
  const trace = (p, end = p.length) => {
    ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < end - 1; i += 1) ctx.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
    ctx.lineTo(p[Math.max(0, end - 1)][0], p[Math.max(0, end - 1)][1]);
  };
  const paint = () => {
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, s.w, s.h);
    if (s.hole > 0) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(face.x, face.y, s.hole * Math.hypot(Math.max(face.x, s.w - face.x), Math.max(face.y, s.h - face.y)) * 1.02, 0, 7);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    if (s.dot > 0) {
      // The place to start: a drop of yellow
      const beat = (Math.sin(gsap.ticker.time * 3.2) + 1) / 2;
      ctx.fillStyle = INK;
      [[10, s.dot], [10 + 26 * beat, s.dot * 0.22 * (1 - beat * 0.6)]].forEach(([r, o]) => {
        ctx.globalAlpha = o;
        ctx.beginPath();
        ctx.arc(s.w / 2, s.h * (s.w < 832 ? 0.55 : 0.6), r, 0, 7);
        ctx.fill();
      });
    }
    if (s.line <= 0) return;
    ctx.globalAlpha = s.line;
    ctx.strokeStyle = INK;
    ctx.lineWidth = s.w < 832 ? 5 : 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (from) {
      const shake = s.jolt * 9;
      const p = from.points.map((a, i) => {
        const u = inOut(clamp(s.morph * 1.45 - (i / COUNT) * 0.45));
        return [a[0] + (to[i][0] - a[0]) * u, a[1] + (to[i][1] - a[1]) * u + shake];
      });
      let start = 0;
      for (let i = 1; i <= COUNT; i += 1) {
        // Where the pen was lifted the parts join while they fly
        if (i === COUNT || (from.lift[i] && s.morph < 0.55)) {
          trace(p.slice(start, i));
          start = i;
        }
      }
    } else if (selfDrawn) {
      const n = Math.max(2, Math.floor(selfDrawn.points.length * s.self));
      let start = 0;
      for (let i = 1; i <= n; i += 1) {
        if (i === n || selfDrawn.lift[i]) {
          trace(selfDrawn.points.slice(start, i));
          start = i;
        }
      }
    } else strokes.forEach((p) => trace(p));
    ctx.stroke();
  };
  resize();
  window.addEventListener('resize', resize);
  gsap.ticker.add(paint);

  const stop = () => {
    gsap.ticker.remove(paint);
    window.removeEventListener('resize', resize);
    window.removeEventListener('keydown', onKey);
    root.remove();
  };

  /* The invitation */
  let timer = null;
  let left = false; // the drawing is finished
  let pen = null;

  const drawSelf = (duration = 1.5) => {
    // The saved or the standard drawing, drawn by nobody
    const size = Math.min(s.w * 0.5, s.h * 0.36);
    const y = s.h * (s.w < 832 ? 0.55 : 0.6);
    gsap.to(s, { dot: 0, duration: 0.3, overwrite: 'auto' });
    const { points, lift } = resample(drawing.strokes, 260);
    selfDrawn = { points: points.map(([a, b]) => [s.w / 2 + ((a - 50) / 100) * size, y + ((b - 50) / 100) * size]), lift };
    return gsap.fromTo(s, { self: 0 }, { self: 1, duration, ease: 'sine.inOut' });
  };
  const idle = (ms) => {
    clearTimeout(timer);
    timer = setTimeout(() => drawSelf().then(() => !left && selfDrawn && leave(0.25)), ms);
  };
  const soon = () => {
    clearTimeout(timer);
    const enough = inkLength(strokes) > 90;
    gsap.killTweensOf(go);
    gsap.to(go, { autoAlpha: enough ? 1 : 0, y: enough ? 0 : 12, duration: 0.3 });
    if (!enough) {
      idle(5000);
      return;
    }
    // The button fills up; then it goes by itself
    gsap.fromTo(go, { '--fill': 0 }, { '--fill': 1, duration: 1.9, ease: 'none', onComplete: () => leave() });
  };
  const at = (e) => [e.clientX, e.clientY];
  canvas.addEventListener('pointerdown', (e) => {
    if (left || pen !== null || e.button) return;
    pen = e.pointerId;
    try { canvas.setPointerCapture(pen); } catch { /* a synthetic pointer */ }
    clearTimeout(timer);
    gsap.killTweensOf(s, 'self');
    gsap.killTweensOf(go);
    selfDrawn = null;
    strokes.push([at(e), at(e)]);
    gsap.to(text, { opacity: 0, duration: 0.4 });
    gsap.to(s, { dot: 0, duration: 0.3 });
    gsap.set(go, { '--fill': 0 });
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pen || left) return;
    const line = strokes.at(-1);
    (e.getCoalescedEvents?.() ?? [e]).concat(e).forEach((c) => {
      const p = at(c);
      const l = line.at(-1);
      if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 2.5) line.push(p);
    });
  });
  const up = (e) => {
    if (e.pointerId !== pen) return;
    pen = null;
    if (!left) soon();
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  root.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
  const onKey = (e) => {
    if (e.key === 'Escape') skip.click();
  };
  window.addEventListener('keydown', onKey);
  go.addEventListener('click', () => leave());
  skip.addEventListener('click', () => {
    if (left) return;
    strokes = [];
    clearTimeout(timer);
    gsap.killTweensOf(s, 'self');
    drawSelf(0.45).then(() => leave());
    left = true;
  });

  const invite = () => {
    // The words come in with CSS (loader.css), so they never wait for this file
    gsap.to(s, { dot: 1, duration: 0.5, delay: first ? 0.2 : 0.7 });
    idle(first ? 4200 : 9000);
  };

  if (!first) {
    root.classList.add('is-again');
    document.documentElement.classList.remove('is-back');
    view.calm = 1;
    gsap.to(s, { hole: 0, duration: 0.75, ease: 'power3.inOut', onComplete: () => { restHero(); invite(); } });
  } else {
    // Came to a place further down the page: there is no portrait to draw
    const plain = () => ready.then(() => gsap.timeline({ onComplete: stop }).add(() => { view.covered = false; finish(); }).to(root, { autoAlpha: 0, duration: 0.45 }));
    if (window.location.hash.length > 1) plain();
    else if (!returning) invite();
    else ready.then(() => (window.scrollY > 40 ? plain() : drawSelf(0.6).then(() => leave())));
  }

  /* The line becomes him */
  let gone = false;
  async function leave(delay = 0) {
    if (gone) return;
    gone = true;
    left = true;
    clearTimeout(timer);
    gsap.killTweensOf(go);
    if (strokes.length && inkLength(strokes) > 90) keepDrawing(strokes);
    const px = strokes.length && inkLength(strokes) > 90 ? resample(strokes, COUNT) : null;
    // Drawn from right to left: turn it round, so the line does not cross itself
    const base = px ?? resample(selfDrawn ? splitAt(selfDrawn) : drawing.strokes, COUNT);
    gsap.to([text, go, skip], { autoAlpha: 0, duration: 0.3, overwrite: true });
    const [, lib] = await Promise.all([ready, libs, wait(delay * 1000)]);
    if (window.scrollY > 40) window.scrollTo(0, 0);
    view.covered = false;

    const b = box();
    const rest = b.width / PHOTO.w;
    resize();
    to = Array.from({ length: COUNT }, (_, i) => [b.left + OUTLINE[i * 2] * rest, b.top + OUTLINE[i * 2 + 1] * rest]);
    if (base.points[0][0] > base.points.at(-1)[0] + 40 && !base.lift.some(Boolean)) base.points.reverse();
    from = base;
    root.style.pointerEvents = 'none';
    root.style.background = 'none'; // the inline first-paint colour; the canvas is the paper from here
    view.calm = 1; // he holds still until the glasses are on
    restHero();

    let glasses = null;
    try {
      if (lib) glasses = pairOf(lib, root.querySelector('[data-loader-canvas]'), b, rest);
    } catch {
      // no WebGL: the paper opens without them
    }
    const land = 1.32;
    const tl = gsap.timeline({ onComplete: () => { glasses?.stop(); stop(); } });
    tl.to(s, { morph: 1, duration: 1.15, ease: 'none' }, 0);
    if (glasses) glasses.drop(tl, land);
    tl.fromTo(s, { jolt: 1 }, { jolt: 0, duration: 0.7, ease: 'elastic.out(1, 0.28)', immediateRender: false }, land)
      .to(s, { hole: 1, duration: 1.15, ease: 'power3.inOut' }, land + 0.08)
      .to(s, { line: 0, duration: 0.35, ease: 'none' }, land + 0.62)
      .add(() => heroEntrance(returning || !first), land + 0.6)
      .to(view, { calm: 0, duration: 1.5, ease: 'sine.inOut' }, land + 1.1)
      .add(finish, land + 1);
    if (returning) tl.timeScale(1.25);
  }
}

/** Points with pen lifts, back to separate strokes. */
function splitAt({ points, lift }) {
  const out = [];
  points.forEach((p, i) => {
    if (!i || lift[i]) out.push([]);
    out.at(-1).push(p);
  });
  return out;
}

/** The 3D glasses fall, open and turn once, and stop exactly on his face. */
function pairOf([{ createGlasses }, { createStage }], canvas, b, rest) {
  const stage = createStage(canvas, { dpr: phone ? 1.5 : 2 });
  const { w, h } = stage.size;
  const pair = createGlasses();
  stage.scene.add(pair.group);
  const end = { x: b.left + (FACE.x / PHOTO.w) * b.width - w / 2, y: h / 2 - b.top - (FACE.y / PHOTO.h) * b.height, size: FACE.size * rest };
  const s = { x: end.x, y: h * 0.5 + end.size * 3.2, size: end.size * 2.1, rx: 1.3, ry: FACE.ry - Math.PI * 2, rz: 0.5, fold: 1 };
  const draw = () => {
    pair.group.position.set(s.x, s.y, 0);
    pair.group.rotation.set(s.rx, s.ry, s.rz);
    pair.group.scale.setScalar(s.size);
    pair.setFold(s.fold);
    stage.render();
  };
  draw(); // compiles the shaders before anything moves
  gsap.ticker.add(draw);
  return {
    drop(tl, land) {
      const t = land - 0.95;
      tl.to(s, { y: end.y, duration: 0.95, ease: 'power2.in' }, t)
        .to(s, { size: end.size, duration: 0.95, ease: 'power1.in' }, t)
        .to(s, { ry: FACE.ry, rx: FACE.rx, rz: FACE.rz, duration: 0.95, ease: 'power2.out' }, t)
        .to(s, { fold: 0, duration: 0.6, ease: 'power2.inOut' }, t + 0.2)
        // The arm on the far side goes behind his head
        .add(() => { pair.arms[0].visible = false; }, land - 0.05)
        .fromTo(s, { y: end.y - end.size * 0.12 }, { y: end.y, duration: 0.6, ease: 'elastic.out(1, 0.35)', immediateRender: false }, land)
        .to(canvas, { opacity: 0, duration: 0.3, ease: 'none' }, land + 0.62);
    },
    stop() {
      gsap.ticker.remove(draw);
      stage.dispose();
    },
  };
}
