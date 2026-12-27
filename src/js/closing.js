import gsap from 'gsap';
import { motionReduced } from './motion.js';
import { borrowThread } from './run.js';
import { createPortrait } from './portrait.js';
import { createLamp } from './lamp.js';
import { onDrawing } from './drawing.js';
import { LEAP } from './figures.js';
import { calm, phone as small, prepare } from './quality.js';

/**
 * THE LAST SCREEN: A CINEMA. The credits roll. Then there is one more scene: he comes at you,
 * and he does not stop at the edge of the screen. The people in the seats duck.
 */
const HAIR = [
  'M-31 -62C-34 -92 -14 -104 2 -103C22 -103 36 -88 32 -60C36 -40 24 -18 0 -18C-24 -18 -35 -40 -31 -62Z',
  'M-34 -58C-46 -84 -28 -108 -8 -104C2 -116 26 -110 32 -96C46 -88 44 -62 34 -54C34 -34 22 -18 0 -18C-22 -18 -34 -34 -34 -58Z',
  'M-30 -64C-32 -90 -16 -100 0 -100C18 -100 32 -90 30 -64C34 -50 40 -26 34 -6C20 -14 -20 -14 -34 -6C-40 -26 -34 -50 -30 -64Z',
  'M-30 -62C-31 -88 -15 -99 0 -99C16 -99 31 -88 30 -62C31 -36 20 -18 0 -18C-20 -18 -31 -36 -30 -62ZM-12 -98C-16 -122 16 -122 12 -98Z',
];
// far: the row next to the screen. x of every person, on a line of 1600
const ROWS = [
  { far: true, y: 220, size: 0.86, people: [90, 330, 500, 760, 1010, 1180, 1420] },
  { far: false, y: 296, size: 1.28, people: [-10, 235, 590, 890, 1270, 1545] },
];
const seats = () => ROWS.map((r, k) => `<g data-row class="cin-row${r.far ? ' is-far' : ''}">${r.people.map((x, i) => `<g transform="translate(${x} ${r.y - ((i * 5 + k) % 3) * 7}) scale(${r.size})"><path data-head data-x="${x}" d="${HAIR[(i * 3 + 1 + k) % 4]}M-13 -30H13V-8C30 -4 66 4 78 30C84 48 86 90 86 190H-86C-86 90 -84 48 -78 30C-66 4 -30 -4 -13 -8Z"/></g>`).join('')}</g>`).join('');

export function initClosing() {
  const root = document.querySelector('[data-closing]');
  const box = root?.querySelector('[data-cinema]');
  if (!box) return;
  const $ = (n) => box.querySelector(`[data-cin-${n}]`);
  const [screen, roll, skip, wait, film, rays, shade, next, pop, him, again] = ['screen', 'roll', 'skip', 'wait', 'film', 'rays', 'shade', 'next', 'pop', 'him', 'again'].map($);
  const canvas = him.querySelector('canvas');
  const img = him.querySelector('img');
  $('seats').innerHTML = seats();
  const rows = box.querySelectorAll('[data-row]');
  const heads = [...box.querySelectorAll('[data-head]')];
  const still = motionReduced();
  shade.src = '/images/parthiv-leap-shadow.webp'; // the blur is in the picture

  // roll: how far the credits are. The rest is how he stands in the air: z is his size, out is 1 when he has left the screen
  const s = { y: 0, end: 1, speed: 0, mx: 0, my: 0, tx: 0, ty: 0, z: 1, x: 0, lift: 0, turn: 0, out: 0, float: 0, spin: 0 };
  const lamp = createLamp(-0.5, -0.6);
  let portrait = null;
  let scene = null;

  const measure = () => {
    s.end = roll.offsetHeight;
    // His shadow lies on the screen, in the same place as he
    shade.style.setProperty('--sx', `${him.offsetLeft - him.offsetWidth * 0.15 - screen.offsetLeft + screen.offsetWidth / 2}px`);
    shade.style.setProperty('--sy', `${him.offsetTop - him.offsetHeight * 0.1 - screen.offsetTop}px`);
    // The screen, seen from the layer he is on
    const [w, h] = [box.clientWidth, box.clientHeight];
    const left = (w - screen.offsetWidth) / 2;
    s.clip = [screen.offsetTop, left, h - screen.offsetTop - screen.offsetHeight, left];
    portrait?.resize();
    put();
  };
  const put = () => {
    roll.style.transform = `translate3d(0, ${-s.y.toFixed(2)}px, 0)`;
    if (!s.clip) return;
    const [mx, my] = [s.mx * s.out, s.my * s.out];
    him.style.transform = `translate3d(${(s.x + mx * 22).toFixed(1)}px, ${(s.lift + my * 10 + s.float).toFixed(1)}px, 0) rotate(${(s.turn + mx * 1.2).toFixed(2)}deg) scale(${s.z.toFixed(4)})`;
    shade.style.transform = `translate3d(${(s.x + 46 - mx * 26).toFixed(1)}px, ${(s.lift + 40 - my * 12 - s.float).toFixed(1)}px, 0) rotate(${s.turn.toFixed(2)}deg) scale(${(s.z * 0.97).toFixed(4)})`;
    pop.style.clipPath = s.out >= 1 ? 'none' : `inset(${s.clip.map((v) => `${(v - s.out * 900).toFixed(1)}px`).join(' ')} round 0.5rem)`;
  };
  const draw = () => portrait?.draw(s.mx, s.my);
  const light = calm(draw);
  const wide = small ? ' scale(4)' : ''; // the rays are a small layer made big on a phone

  const watch = new ResizeObserver(measure);
  [screen, roll].forEach((el) => watch.observe(el));

  let asked = false;
  const buildHim = () => {
    if (asked) return undefined;
    asked = true;
    img.loading = 'eager';
    return createPortrait(canvas, img, { who: LEAP, lamp }).then((p) => {
      portrait = p;
      p.resize();
      draw();
      him.classList.add('has-depth');
      onDrawing(draw);
    }, () => {});
  };
  // On a phone in a quiet moment, so the big picture is not unpacked in the middle of a swipe
  prepare(buildHim);
  new IntersectionObserver(([entry], io) => {
    if (!entry.isIntersecting) return;
    io.disconnect();
    buildHim();
  }, { rootMargin: '150% 0px' }).observe(root);
  canvas.addEventListener('webglcontextlost', () => { portrait = null; him.classList.remove('has-depth'); });

  // Without motion: the last picture of the film, and he is already out
  if (still) {
    s.out = 1;
    roll.hidden = true;
    skip.hidden = true;
    gsap.set([film, him], { visibility: 'visible' });
    gsap.set(shade, { opacity: 0.34 });
    gsap.set(box.querySelectorAll('.cin-bar'), { scaleY: 0 });
    measure();
    return;
  }

  /** After the credits. */
  const play = () => {
    scene?.kill();
    s.speed = 0;
    skip.hidden = true;
    again.hidden = true;
    const bars = box.querySelectorAll('.cin-bar');
    const words = next.querySelectorAll('p, h2 > *, a');
    // He starts as a dot in the middle of the light
    const far = screen.offsetWidth * 0.16 - (him.offsetLeft + him.offsetWidth * 0.53 - box.clientWidth / 2);
    const deep = screen.offsetTop + screen.offsetHeight * 0.42 - (him.offsetTop + him.offsetHeight * 0.45);
    Object.assign(s, { out: 0, z: 0.03, x: far, lift: deep, turn: -38 });
    gsap.set(film, { visibility: 'hidden' });
    gsap.set(him, { visibility: 'hidden' });
    gsap.set(shade, { opacity: 0 });
    gsap.set(bars, { scaleY: 1 });
    gsap.set(words, { autoAlpha: 0 });
    put();
    scene = gsap.timeline({ onUpdate: put, onComplete: () => { again.hidden = false; } })
      // The lights go out, and nobody stands up yet
      .to(wait, { autoAlpha: 1, duration: 0.25 })
      .fromTo(wait.childNodes[1], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, 0.75)
      .add('film', 2)
      .set(wait, { autoAlpha: 0 }, 'film')
      .set([film, him], { visibility: 'visible' }, 'film')
      .set(roll, { visibility: 'hidden' }, 'film')
      // From far away, faster and faster
      .to(s, { z: 0.6, turn: -7, x: far * 0.5, lift: deep * 0.5, duration: 1.15, ease: 'power3.in' }, 'film')
      .fromTo(s, { spin: 0 }, { spin: 1, duration: 1.15, ease: 'power2.in' }, 'film')
      // One moment where the film nearly stops
      .to(s, { z: 0.66, turn: -4, x: far * 0.42, lift: deep * 0.42, duration: 0.55, ease: 'none' }, 'film+=1.15')
      .to(s, { spin: 0.04, duration: 0.3 }, 'film+=1.15')
      // And out
      .add('out', 'film+=1.7')
      .to(s, { z: 1, turn: 0, x: 0, lift: 0, duration: 0.62, ease: 'back.out(2.4)' }, 'out')
      .to(s, { out: 1, duration: 0.2, ease: 'power2.in' }, 'out')
      .to(bars, { scaleY: 0, duration: 0.3, ease: 'power3.out' }, 'out')
      .fromTo(screen, { scale: 1, rotation: 0 }, { keyframes: { scale: [1, 0.955, 1.012, 1], rotation: [0, -0.9, 0.35, 0] }, duration: 0.8, ease: 'power1.out' }, 'out')
      .fromTo(shade, { opacity: 0 }, { opacity: 0.34, duration: 0.3 }, 'out')
      .to(heads, { y: (i, el) => (el.closest('.is-far') ? 34 : 46) + gsap.utils.random(0, 16), x: (i, el) => Math.sign(Number(el.dataset.x) - 960) * gsap.utils.random(8, 26), duration: 0.24, ease: 'power3.out', stagger: { each: 0.012, from: 'random' } }, 'out+=0.03')
      .to(heads, { y: 0, x: 0, duration: 1.3, ease: 'power2.inOut', stagger: { each: 0.09, from: 'random' } }, 'out+=1.15')
      .fromTo(words, { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.07, ease: 'back.out(1.8)' }, 'out+=0.12');
  };

  const start = () => {
    gsap.fromTo(screen, { opacity: 0.25 }, { opacity: 1, duration: 1.1, ease: 'power2.out' });
    gsap.to(s, { speed: 1, duration: 1.2, delay: 1.1, ease: 'power1.in' });
  };
  skip.addEventListener('click', play);
  again.addEventListener('click', play);
  root.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    s.over = true;
    s.tx = (e.clientX / window.innerWidth - 0.5) * 2;
    s.ty = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });
  root.addEventListener('pointerleave', () => { s.over = false; });

  let angle = 0;
  const frame = (t, delta) => {
    const dt = Math.min(60, delta) / 1000;
    if (s.speed && !scene) {
      s.y += dt * s.speed * Math.max(74, screen.clientHeight * 0.17);
      if (s.y >= s.end - screen.clientHeight * 0.25) play();
    }
    if (!s.over) {
      s.tx = Math.sin(t * 0.55) * 0.7;
      s.ty = Math.sin(t * 0.41 + 1) * 0.35;
    }
    const k = 1 - Math.exp(-dt * 5);
    s.mx += (s.tx - s.mx) * k;
    s.my += (s.ty - s.my) * k;
    s.float = Math.sin(t * 1.1) * 7 * s.out;
    angle += dt * (3 + s.spin * 160);
    if (scene) rays.style.transform = `rotate(${angle.toFixed(2)}deg)${wide}`;
    put();
    if (!small) rows.forEach((r, i) => { r.style.transform = `translate(${(-s.mx * (i ? 34 : 15)).toFixed(1)}px, 0)`; });
    if (scene) {
      lamp.x = -0.45 + s.mx * 0.5;
      lamp.y = -0.6 + s.my * 0.3;
      light(t, delta);
    }
  };
  new IntersectionObserver(([entry]) => {
    gsap.ticker.remove(frame);
    if (entry.isIntersecting) gsap.ticker.add(frame);
  }).observe(root);
  let begun = false;
  new IntersectionObserver(([entry]) => {
    const seen = entry.intersectionRatio > 0.45;
    borrowThread('closing', seen);
    if (seen && !begun) {
      begun = true;
      start();
    }
  }, { threshold: [0, 0.45, 0.8] }).observe(root);
}
