import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { dpr } from './quality.js';

/**
 * ONE THREAD. The red thread of the hero goes on beside the whole page, down to the last screen:
 * it is as long as the way you have come, with a needle at its end and a knot for every chapter.
 * It leaves the edge twice: to draw Parthiv in "About" (about.js) and to weave the cloth (gift.js).
 */
const N = 30;
const away = new Set();
let canvas = null;

/** Someone else is using the thread now. */
export function borrowThread(who, yes) {
  if (yes) away.add(who);
  else away.delete(who);
  canvas?.parentElement.classList.toggle('is-away', away.size > 0);
}

export function initRun() {
  const rail = document.querySelector('.chapter-rail');
  if (!rail) return;
  canvas = document.createElement('canvas');
  canvas.className = 'run';
  canvas.setAttribute('aria-hidden', 'true');
  rail.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const dots = Array.from(rail.querySelectorAll('[data-rail-target]'));
  const swing = new Float32Array(N);
  const speed = new Float32Array(N);
  const s = { w: 1, h: 1, phone: false, end: 0, moving: true };
  let stops = [];

  const TOP = 0.14;
  const LOW = 0.86;
  const layout = () => {
    s.w = canvas.clientWidth;
    s.h = canvas.clientHeight;
    s.phone = window.innerWidth < 1152;
    const k = dpr(2);
    canvas.width = Math.round(s.w * k);
    canvas.height = Math.round(s.h * k);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    // The needle reaches a knot exactly when its chapter begins
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    stops = dots.map((dot, i) => {
      const el = document.getElementById(dot.dataset.railTarget);
      const y = TOP + (LOW - TOP) * (i / (dots.length - 1));
      dot.parentElement.style.top = `${y * 100}%`;
      return [i ? Math.min(max, el.getBoundingClientRect().top + window.scrollY) : 0, y];
    });
    stops.push([max, 0.95]);
    s.moving = true;
  };
  const reach = (y) => {
    let i = 1;
    while (i < stops.length - 1 && y > stops[i][0]) i += 1;
    const [a, b] = [stops[i - 1], stops[i]];
    return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (y - a[0]) / Math.max(1, b[0] - a[0])));
  };

  let last = window.scrollY;
  const draw = (time, delta) => {
    const y = window.scrollY;
    const push = Math.max(-60, Math.min(60, y - last));
    last = y;
    const goal = reach(y) * s.h;
    s.end += (goal - s.end) * (1 - Math.exp(-delta / 90));
    if (push || Math.abs(goal - s.end) > 0.3) s.moving = true;
    if (!s.moving || away.size) return;
    let energy = Math.abs(goal - s.end);
    const tip = Math.min(N - 1, Math.round((s.end / s.h) * (N - 1)));
    for (let k = 1; k < N; k += 1) {
      if (push) speed[k] -= push * 0.05 * Math.sin((Math.PI * k) / Math.max(2, tip * 1.15));
      const next = k < N - 1 ? swing[k + 1] : swing[k];
      speed[k] = (speed[k] + (swing[k - 1] + next - 2 * swing[k]) * 0.3 - swing[k] * 0.045) * 0.92;
    }
    const reachX = s.phone ? 3 : 24;
    for (let k = 1; k < N; k += 1) {
      swing[k] = Math.max(-reachX, Math.min(reachX * 0.5, swing[k] + speed[k]));
      energy += Math.abs(speed[k]);
    }
    s.moving = energy > 0.05;

    ctx.clearRect(0, 0, s.w, s.h);
    const x = s.phone ? s.w - 6 : s.w - 24;
    const at = (v) => {
      const f = (v / s.h) * (N - 1);
      const i = Math.min(N - 2, Math.floor(f));
      return x + swing[i] + (swing[i + 1] - swing[i]) * (f - i);
    };
    ctx.beginPath();
    ctx.moveTo(at(0), -4);
    for (let v = 12; v < s.end; v += 12) ctx.lineTo(at(v), v);
    ctx.lineTo(at(s.end), s.end);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // A light edge, so the red can be seen on every colour of the page
    ctx.strokeStyle = 'rgb(255 253 246 / 0.92)';
    ctx.lineWidth = s.phone ? 5 : 7.5;
    ctx.stroke();
    ctx.strokeStyle = '#d8261c';
    ctx.lineWidth = s.phone ? 3 : 4.5;
    ctx.stroke();
    // The needle
    const back = Math.max(0, s.end - 14);
    ctx.save();
    ctx.translate(at(s.end), s.end);
    ctx.rotate(Math.atan2(s.end - back, at(s.end) - at(back)) - Math.PI / 2);
    const n = s.phone ? 0.6 : 1;
    ctx.scale(n, n);
    ctx.beginPath();
    ctx.moveTo(-3.6, 1);
    ctx.quadraticCurveTo(-4, -5, 0, -5);
    ctx.quadraticCurveTo(4, -5, 3.6, 1);
    ctx.lineTo(0.6, 30);
    ctx.lineTo(-0.6, 30);
    ctx.closePath();
    ctx.fillStyle = '#0d0d0d';
    ctx.strokeStyle = '#fffdf6';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fill();
    ctx.restore();

    dots.forEach((dot, i) => {
      dot.classList.toggle('is-done', stops[i][1] * s.h <= s.end + 1);
      if (!s.phone) dot.style.transform = `translate3d(${(at(stops[i][1] * s.h) - x).toFixed(1)}px, 0, 0)`;
    });
  };
  layout();
  ScrollTrigger.addEventListener('refresh', layout);
  new ResizeObserver(layout).observe(canvas);
  gsap.ticker.add(draw);
}
