import gsap from 'gsap';
import { lensPath } from './glasses-shape.js';
import { phone, prepare } from './quality.js';

/**
 * HOW I SEE IT: the page shows ordinary things in plain line art. A pair of 3D
 * glasses passes over them, and inside the lenses the same spot shows the idea.
 * Then the lens fills the screen, and the next ordinary thing arrives.
 *
 * Two copies of each scene sit on top of each other. The "window" is cut to the
 * lens shape and moves; its content moves the opposite way, so it stays put.
 * Everything that moves per frame is a transform.
 */
const PAIRS = 3;

export function initSee() {
  const host = document.querySelector('#see');
  const section = host?.querySelector('[data-see-track]');
  const stageEl = section?.querySelector('[data-see-stage]');
  if (!stageEl) return;
  section.classList.add('is-live');

  const win = section.querySelector('[data-see-window]');
  const inner = section.querySelector('[data-see-inner]');
  const canvas = section.querySelector('[data-see-canvas]');
  const plain = Array.from(section.querySelectorAll('[data-see-plain]'));
  const vivid = Array.from(section.querySelectorAll('[data-see-vivid]'));
  const steps = Array.from(section.querySelectorAll('[data-see-dot]'));
  const header = document.querySelector('[data-header]');

  const view = { w: 1, h: 1, size: 1, bw: 1, bh: 1, zoom: 8 };
  // x, y: centre of the glasses as a fraction of the screen. k: zoom into the right lens, 0..1
  const s = { x: -0.5, y: 0.5, k: 0, rx: 0, ry: 0, up: 0, scene: 0 };
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  let gl = null;

  const measure = () => {
    view.w = stageEl.clientWidth;
    view.h = stageEl.clientHeight;
    view.size = Math.min(view.w * (view.w < 832 ? 0.56 : 0.34), view.h * 0.52);
    view.bw = view.size * 2.1;
    view.bh = view.size * 0.9;
    win.style.width = `${view.bw}px`;
    win.style.height = `${view.bh}px`;
    // Slightly larger than the opening, so the frame always covers the cut
    win.style.clipPath = `path("${lensPath(view.size, view.bw / 2, view.bh / 2, 1.03)}")`;
    // Enough for one lens to cover the corners of the screen
    view.zoom = 2.6 * Math.max(view.w / (view.size * 0.6), view.h / (view.size * 0.5));
    gl?.stage.resize(view.w, view.h);
  };
  new ResizeObserver(measure).observe(stageEl);
  measure();

  let last = '';
  const draw = () => {
    mouse.x += (mouse.tx - mouse.x) * 0.09;
    mouse.y += (mouse.ty - mouse.y) * 0.09;
    // Nothing moved: the picture on the screen is still right
    const now = [s.x, s.y, s.k, s.rx, s.ry, mouse.x, mouse.y, view.w, view.h].map((v) => v.toFixed(4)).join();
    if (now === last) return;
    last = now;
    const free = 1 - Math.min(1, s.k * 3);
    const k = view.zoom ** s.k;
    // While zooming, steer the right lens to the middle of the screen
    const cx = view.w * (s.x + mouse.x * 0.2 * free);
    const cy = view.h * (s.y + mouse.y * 0.22 * free);
    const aim = s.k === 0 ? 0 : 1 - (1 - Math.min(1, s.k * 1.6)) ** 2;
    const lx = cx + 0.545 * view.size * k;
    const x = cx + (view.w / 2 - lx) * aim;
    const y = cy + (view.h / 2 - cy) * aim;
    const left = x - view.bw / 2;
    const top = y - view.bh / 2;
    win.style.transform = `translate3d(${left.toFixed(2)}px, ${top.toFixed(2)}px, 0) scale(${k.toFixed(4)})`;
    // Undo the window's move and zoom for what is inside it
    const ox = view.bw / 2;
    const oy = view.bh / 2;
    const q = 1 / k;
    inner.style.transform = `translate3d(${(ox - (left + ox) * q).toFixed(2)}px, ${(oy - (top + oy) * q).toFixed(2)}px, 0) scale(${q.toFixed(5)})`;

    if (gl) {
      const g = gl.pair.group;
      const show = s.k < 0.62;
      if (show) {
        g.position.set(x - view.w / 2, view.h / 2 - y, 0);
        g.scale.setScalar(view.size * k);
        g.rotation.set(s.rx + mouse.y * 0.05 * free, s.ry + (mouse.tx - mouse.x) * 0.3 * free, 0);
        gl.stage.render();
      }
      canvas.style.opacity = String(Math.min(1, Math.max(0, (0.6 - s.k) * 6)));
    }
  };

  let asked = false;
  const loadModel = async () => {
    if (asked) return;
    asked = true;
    try {
      const [{ createGlasses }, { createStage }] = await Promise.all([import('./glasses3d.js'), import('./stage3d.js')]);
      const stage = createStage(canvas, { dpr: phone ? 1.5 : 1.75 });
      const pair = createGlasses();
      // Look through them: almost clear glass, and no arms in the way
      pair.lens.opacity = 0.05;
      pair.lens.depthWrite = false;
      pair.arms.forEach((arm) => {
        arm.visible = false;
      });
      stage.scene.add(pair.group);
      await stage.ready();
      gl = { stage, pair };
      last = '';
      measure();
    } catch {
      section.classList.add('no-model'); // the lens windows still work without the frame
    }
  };
  new IntersectionObserver(
    ([entry], io) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      loadModel();
    },
    { rootMargin: phone ? '10% 0px' : '120% 0px' }
  ).observe(section);
  prepare(loadModel);
  new IntersectionObserver(([entry]) => {
    gsap.ticker.remove(draw);
    if (entry.isIntersecting) gsap.ticker.add(draw);
  }).observe(section);

  if (window.matchMedia('(pointer: fine)').matches) {
    stageEl.addEventListener(
      'pointermove',
      (e) => {
        mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
        mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
      },
      { passive: true }
    );
  }

  // The film --------------------------------------------------------------
  let shown = 0;
  const show = (i) => {
    if (i === shown) return;
    shown = i;
    vivid.forEach((el, n) => el.classList.toggle('is-on', n === i));
    steps.forEach((el, n) => el.classList.toggle('is-on', n <= i));
  };
  steps[0]?.classList.add('is-on');
  let tone = '';

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.4,
    },
  });

  for (let i = 0; i < PAIRS; i += 1) {
    const words = plain[i].querySelectorAll('.see-word > span');
    const art = plain[i].querySelector('svg');
    const paths = plain[i].querySelectorAll('[data-draw]');
    // The first picture draws itself while the section scrolls in, so the screen is never empty
    const intro = i ? tl : gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: section, start: 'top 70%', end: 'top top', scrub: 0.4 } });
    intro
      .fromTo(words, { yPercent: 120 }, { yPercent: 0, duration: 0.12, stagger: 0.02, ease: 'power3.out' }, i + 0.005)
      .fromTo(art, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.12, ease: 'power2.out' }, i + 0.02)
      .fromTo(paths, { strokeDashoffset: 1 }, { strokeDashoffset: 0, autoRound: false, duration: 0.16, stagger: 0.008 }, i + 0.02);
    tl.set(s, { scene: i, k: 0, x: -0.45, y: 0.62, up: 0 }, i)
      // Glasses fly in, read the headline, then the drawing
      .to(s, { x: 0.3, y: 0.36, duration: 0.2, ease: 'power2.out' }, i + 0.1)
      .fromTo(s, { ry: 0.55, rx: -0.2 }, { ry: 0, rx: 0, duration: 0.2, ease: 'power2.out' }, i + 0.1)
      .to(s, { x: 0.68, y: 0.38, duration: 0.14, ease: 'sine.inOut' }, i + 0.3)
      .to(s, { x: 0.34, y: 0.7, duration: 0.14, ease: 'sine.inOut' }, i + 0.44)
      .to(s, { k: 1, duration: 0.18, ease: 'power2.in' }, i + 0.6);
    // The finished idea slides up and away, the next ordinary thing is behind it
    if (i < PAIRS - 1) tl.to(s, { up: 1, duration: 0.1, ease: 'power2.inOut' }, i + 0.9);
  }
  tl.to({}, { duration: 0.02 }, PAIRS - 0.02);

  tl.eventCallback('onUpdate', () => {
    const t = Math.min(tl.time(), PAIRS - 0.001);
    show(Math.floor(t));
    // Once the lens fills the screen, the plain picture behind it is cleared away
    plain.forEach((el, n) => el.classList.toggle('is-on', n === Math.floor(t) && t % 1 < 0.8));
    const next = s.k > 0.55 && s.up < 0.75 ? 'paper' : 'dark';
    if (next !== tone) {
      tone = next;
      host.dataset.liveTone = next;
      section.classList.toggle('is-lit', next === 'paper');
      if (tl.scrollTrigger.isActive) header?.setAttribute('data-theme-tone', next);
    }
    win.style.translate = s.up ? `0 ${(-s.up * view.h * 1.05).toFixed(1)}px` : 'none';
  });
}
