import { phone as small } from './quality.js';
import gsap from 'gsap';
import { drawing, onDrawing } from './drawing.js';
import { motionReduced } from './motion.js';
import { patanClock } from './patan.js';
import { borrowThread } from './run.js';
import { SITE } from './site.js';

/**
 * THE GIFT. The thread of the page is woven into a cloth while the visitor scrolls. It is laid out
 * like a Patan Patola: a border of diamonds, and a net of big diamonds in the middle. Every other
 * diamond holds the visitor's drawing, the ones between them a sign that is made for this visit.
 * The hour in Patan chooses the ground colour. Nothing is sent anywhere.
 */
const W = 1080;
const H = 1350;
const C = 10; // one crossing of threads, in pixels of the picture
const COLS = W / C;
const ROWS = H / C;
const LABEL = 15; // rows at the bottom for the words
const EDGE = 13;
const NET = 42;
const IVORY = '#f7f0dc';
const INK = '#160f0d';
const GROUNDS = [
  { until: 5, name: 'Blue', why: 'because it is night in Patan', ground: '#17265c', a: '#d8261c', b: '#fec504' },
  { until: 9, name: 'Yellow', why: 'because it is morning in Patan', ground: '#f2b705', a: '#b0170f', b: '#0f6b46' },
  { until: 16, name: 'Red', why: 'because the sun is high in Patan', ground: '#b41a12', a: '#fec504', b: '#0f5c3f' },
  { until: 20, name: 'Green', why: 'because it is evening in Patan', ground: '#0d5239', a: '#f2b705', b: '#c4211a' },
  { until: 24, name: 'Blue', why: 'because it is night in Patan', ground: '#17265c', a: '#d8261c', b: '#fec504' },
];

/** The number of this visit. It stays the same until the tab is closed. */
function visitNumber() {
  try {
    const old = Number(sessionStorage.getItem('parthiv-cloth'));
    if (old) return old;
    const fresh = crypto.getRandomValues(new Uint32Array(1))[0] || 1;
    sessionStorage.setItem('parthiv-cloth', String(fresh));
    return fresh;
  } catch {
    return crypto.getRandomValues(new Uint32Array(1))[0] || 1;
  }
}

function dice(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The visitor's drawing as a small grid of threads. */
function motif(size) {
  const c = document.createElement('canvas');
  const k = 8;
  c.width = size * k;
  c.height = size * k;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.lineCap = 'round';
  x.lineJoin = 'round';
  x.lineWidth = k * 1.5;
  x.beginPath();
  drawing.strokes.forEach((line) => line.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo']((0.06 + (a / 100) * 0.88) * size * k, (0.06 + (b / 100) * 0.88) * size * k)));
  x.stroke();
  const d = x.getImageData(0, 0, c.width, c.height).data;
  return (i, j) => {
    if (i < 0 || j < 0 || i >= size || j >= size) return false;
    let n = 0;
    for (let q = 0; q < k; q += 1) for (let p = 0; p < k; p += 1) n += d[((j * k + q) * c.width + i * k + p) * 4 + 3] > 120 ? 1 : 0;
    return n > k * k * 0.42;
  };
}

export function initGift() {
  const root = document.querySelector('[data-gift]');
  if (!root) return;
  const canvas = root.querySelector('[data-gift-canvas]');
  const ctx = canvas.getContext('2d');
  const weft = root.querySelector('[data-gift-weft]');
  const name = root.querySelector('[data-gift-name]');
  const note = root.querySelector('[data-gift-note]');
  const why = root.querySelector('[data-gift-why]');
  const still = motionReduced();
  const seed = visitNumber();
  const code = seed.toString(16).toUpperCase().padStart(8, '0');
  const cloth = document.createElement('canvas');
  const warp = document.createElement('canvas');
  [cloth, warp].forEach((c) => { c.width = W; c.height = H; });
  const s = { v: still ? 1 : 0, built: false };
  let look = GROUNDS[2];

  const label = (o) => {
    const top = (ROWS - LABEL) * C;
    o.fillStyle = IVORY;
    o.fillRect(0, top, W, LABEL * C);
    o.fillStyle = 'rgb(120 90 40 / 0.09)';
    for (let y = top; y < H; y += 5) o.fillRect(0, y, W, 1.5);
    o.fillStyle = look.ground;
    o.fillRect(0, top, W, 6);
    const who = name.value.trim() || 'you';
    o.fillStyle = INK;
    o.textBaseline = 'alphabetic';
    o.textAlign = 'left';
    let px = 72;
    do {
      o.font = `900 ${px}px "Big Shoulders Display", Impact, sans-serif`;
      px -= 4;
    } while (o.measureText(`WOVEN FOR ${who}`.toUpperCase()).width > 640 && px > 30);
    o.fillText(`WOVEN FOR ${who}`.toUpperCase(), 44, top + 80);
    o.font = '500 26px "Space Grotesk", sans-serif';
    o.fillText(`${new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}, no. ${code}`, 44, top + 121);
    o.textAlign = 'right';
    o.font = '600 44px "Cormorant Garamond", serif';
    o.font = 'italic 600 46px "Cormorant Garamond", serif';
    o.fillText('Draw me your idea.', W - 44, top + 78);
    o.font = '500 26px "Space Grotesk", sans-serif';
    o.fillText(SITE, W - 44, top + 121);
  };

  const build = () => {
    const hour = Number(patanClock().slice(0, 2));
    look = GROUNDS.find((g) => hour < g.until);
    const roll = dice(seed);
    const size = 21;
    const art = motif(size);
    // A sign of its own: one eighth is random, the rest is its mirror
    const R = 8;
    const sign = Array.from({ length: R + 1 }, () => Array.from({ length: R + 1 }, () => roll()));
    const tone = [look.a, look.b, IVORY];
    const own = (x, y) => {
      const [a, b] = [Math.max(Math.abs(x), Math.abs(y)), Math.min(Math.abs(x), Math.abs(y))];
      if (a + b > R + 2) return null;
      const v = sign[Math.min(R, a)][Math.min(R, b)];
      if (a + b === R + 2) return look.a;
      return v < 0.3 ? null : tone[Math.floor(((v - 0.3) / 0.7) * 2.999)];
    };
    const steps = 9 + Math.floor(roll() * 4); // the length of one diamond in the border
    const flip = roll() > 0.5;
    const field = ROWS - LABEL;
    const [cx, cy] = [Math.floor(COLS / 2), Math.floor(field / 2)];

    const colour = (i, j) => {
      const side = Math.min(i, COLS - 1 - i, j, field - 1 - j);
      if (side < EDGE) {
        if (side === 0 || side === 2 || side === EDGE - 1) return side === 2 || side === EDGE - 1 ? IVORY : INK;
        if (side === 1 || side === EDGE - 2) return look.a;
        // Diamonds run along the edge, counted from the middle so both ends look the same
        const along = side === i || side === COLS - 1 - i ? j - cy : i - cx;
        const across = side - 6.5;
        const m = ((along % steps) + steps) % steps;
        const d = Math.min(m, steps - m) + Math.abs(across);
        if (d < 1.2) return IVORY;
        if (d < 2.6) return flip ? look.b : INK;
        if (d < 3.8) return look.b === '#fec504' || look.a === '#fec504' ? '#fec504' : IVORY;
        return (along + side) % 2 ? INK : look.ground;
      }
      const [x, y] = [i - cx, j - cy];
      const wrap = (v) => ((v % NET) + NET + NET / 2) % NET - NET / 2;
      let [a, b] = [wrap(x), wrap(y)];
      let mine = true;
      if (Math.abs(a) + Math.abs(b) > NET / 2) {
        [a, b] = [wrap(x + NET / 2), wrap(y + NET / 2)];
        mine = false;
      }
      const d = Math.abs(a) + Math.abs(b);
      if (d >= NET / 2 - 1) return (i + j) % 4 < 2 ? IVORY : look.a;
      if (d === NET / 2 - 2) return INK;
      if (d === NET / 2 - 3) return look.b;
      if (mine) return art(a + (size - 1) / 2, b + (size - 1) / 2) ? IVORY : look.ground;
      return own(a, b) || look.ground;
    };

    const o = cloth.getContext('2d');
    const w = warp.getContext('2d');
    w.fillStyle = '#efe6cd';
    w.fillRect(0, 0, W, H);
    o.fillStyle = look.ground;
    o.fillRect(0, 0, W, H);
    const offsets = Array.from({ length: COLS }, () => Math.round((roll() - 0.5) * 6));
    for (let j = 0; j < ROWS - LABEL; j += 1) {
      for (let i = 0; i < COLS; i += 1) {
        const c = colour(i, j);
        // Dyed threads never lie exactly where they should: that is the soft edge of ikat
        const f = (roll() - 0.5) * 5;
        o.fillStyle = c;
        o.fillRect(i * C + f, j * C, C + 2.5, C);
        o.fillStyle = (i + j) % 2 ? 'rgb(255 255 255 / 0.1)' : 'rgb(0 0 0 / 0.11)';
        o.fillRect(i * C, j * C, C, C);
        o.fillStyle = 'rgb(0 0 0 / 0.17)';
        o.fillRect(i * C, j * C + C - 1.5, C, 1.5);
        w.fillStyle = c;
        w.globalAlpha = 0.8;
        w.fillRect(i * C + 2.5, (j + offsets[i]) * C, 4, C + 0.5);
      }
    }
    label(o);
    s.built = true;
    if (why) why.textContent = `${look.name}, ${look.why}. Your drawing sits in the big diamonds, and the signs between them are made for this visit only.`;
  };

  let shown = -1;
  let fresh = true;
  const draw = () => {
    if (!s.built) return;
    const rows = Math.round(s.v * ROWS);
    if (small && rows === shown && !fresh) return;
    fresh = false;
    const y = H - rows * C;
    ctx.drawImage(warp, 0, 0);
    if (rows) ctx.drawImage(cloth, 0, y, W, H - y, 0, y, W, H - y);
    if (rows < ROWS && rows > 0) {
      // The reed, and the shuttle on its way through
      ctx.fillStyle = INK;
      ctx.fillRect(0, y - 26, W, 9);
      const there = (s.v * ROWS * 0.5) % 2;
      const x = (there < 1 ? there : 2 - there) * W;
      ctx.fillStyle = '#d8261c';
      ctx.fillRect(x, y - 9, W - x, 6);
      ctx.fillStyle = '#5b3417';
      ctx.beginPath();
      ctx.ellipse(x, y - 7, 74, 13, 0, 0, 7);
      ctx.fill();
    }
    if (rows === shown) return;
    shown = rows;
    // Outside the loom the weft is the thread of the page
    weft.style.transform = `translate3d(0, ${((y / H) * canvas.clientHeight).toFixed(1)}px, 0) scaleX(${rows < ROWS && rows > 0 ? 1 : 0})`;
  };

  const make = () => {
    build();
    fresh = true;
    draw();
  };
  onDrawing(() => { if (s.built) make(); });
  name.addEventListener('input', () => {
    label(cloth.getContext('2d'));
    fresh = true;
    draw();
  });
  new IntersectionObserver(
    ([entry], io) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      Promise.all(['900 20px "Big Shoulders Display"', 'italic 600 20px "Cormorant Garamond"', '500 20px "Space Grotesk"'].map((f) => document.fonts.load(f).catch(() => {}))).then(make);
    },
    { rootMargin: '80% 0px' }
  ).observe(root);

  if (!still) {
    root.classList.add('is-live');
    gsap.to(s, {
      v: 1,
      ease: 'none',
      onUpdate: draw,
      scrollTrigger: {
        trigger: root,
        start: 'top 55%',
        end: 'bottom bottom+=12%',
        scrub: 0.5,
        onToggle: ({ isActive }) => borrowThread('gift', isActive),
      },
    });
  }

  /* Take it home */
  const toFile = () => new Promise((resolve) => {
    if (!s.built) build();
    cloth.toBlob((blob) => resolve(blob && new File([blob], 'my-patan-cloth.png', { type: 'image/png' })), 'image/png');
  });
  root.querySelector('[data-gift-save]').addEventListener('click', async () => {
    const file = await toFile();
    if (!file) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    note.textContent = 'Saved. It fits an Instagram post.';
  });
  root.querySelector('[data-gift-share]').addEventListener('click', async () => {
    const file = await toFile();
    const data = { files: [file], text: `I drew an idea and Parthiv's website wove it into a cloth. Draw yours: https://${SITE}` };
    if (file && navigator.canShare?.(data)) {
      try {
        await navigator.share(data);
      } catch {
        // closed the share sheet
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(data.text);
      note.textContent = 'Link copied. Download the cloth and post them together.';
    } catch {
      note.textContent = `Share this link: https://${SITE}`;
    }
  });
}
