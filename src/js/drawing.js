/**
 * THE VISITOR'S DRAWING. One place that knows what was drawn on the first screen (preloader.js).
 * The thread, the object in the hero and the lens all show it. It stays in this browser.
 */
const KEY = 'parthiv-drawing';
const listeners = new Set();

/** Used when nobody draws: a light bulb in one line. Units: a 100x100 box. */
function bulb() {
  const line = [[44, 79], [43, 70], [37, 61]];
  for (let a = 128; a <= 412; a += 9) line.push([50 + 29 * Math.cos((a * Math.PI) / 180), 38 + 29 * Math.sin((a * Math.PI) / 180)]);
  line.push([57, 70], [56, 79], [50, 80], [42, 80], [42, 87], [50, 87.5], [58, 87], [57, 94], [50, 95], [45, 94]);
  return [line];
}

export const drawing = { strokes: bulb(), own: false };

const length = (s) => s.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) : 0), 0);
export const inkLength = (strokes) => strokes.reduce((n, s) => n + length(s), 0);

/** n points at equal distances over all strokes. lift[i] is true where the pen was in the air before point i. */
export function resample(strokes, n) {
  const list = strokes.filter((s) => s.length > 1);
  const total = inkLength(list) || 1;
  const points = [];
  const lift = [];
  let left = n;
  list.forEach((s, k) => {
    const len = length(s);
    const count = k === list.length - 1 ? left : Math.max(2, Math.min(left - 2 * (list.length - 1 - k), Math.round((n * len) / total)));
    left -= count;
    let i = 1;
    let walked = 0;
    for (let j = 0; j < count; j += 1) {
      const at = (len * j) / Math.max(1, count - 1);
      let step = Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
      while (walked + step < at && i < s.length - 1) {
        walked += step;
        i += 1;
        step = Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
      }
      const t = step ? Math.min(1, (at - walked) / step) : 0;
      points.push([s[i - 1][0] + (s[i][0] - s[i - 1][0]) * t, s[i - 1][1] + (s[i][1] - s[i - 1][1]) * t]);
      lift.push(j === 0 && k > 0);
    }
  });
  return { points, lift };
}

/** A soft SVG path through the strokes. */
export function toPath(strokes) {
  const f = (v) => Math.round(v * 10) / 10;
  return strokes
    .map((s) => {
      let d = `M${f(s[0][0])} ${f(s[0][1])}`;
      for (let i = 1; i < s.length - 1; i += 1) d += `Q${f(s[i][0])} ${f(s[i][1])} ${f((s[i][0] + s[i + 1][0]) / 2)} ${f((s[i][1] + s[i + 1][1]) / 2)}`;
      return `${d}L${f(s.at(-1)[0])} ${f(s.at(-1)[1])}`;
    })
    .join('');
}

/** Takes strokes in screen pixels and keeps them centred in a 100x100 box. */
export function keepDrawing(raw) {
  const all = raw.flat();
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = 100 / Math.max(x1 - x0, y1 - y0, 60);
  const { points, lift } = resample(raw, 220);
  const strokes = [];
  points.forEach(([x, y], i) => {
    if (!i || lift[i]) strokes.push([]);
    strokes.at(-1).push([50 + (x - (x0 + x1) / 2) * k, 50 + (y - (y0 + y1) / 2) * k].map((v) => Math.round(v * 10) / 10));
  });
  drawing.strokes = strokes;
  drawing.own = true;
  try {
    localStorage.setItem(KEY, JSON.stringify(strokes));
  } catch {
    // it simply is not remembered
  }
  listeners.forEach((fn) => fn());
}

/** Calls fn now and every time there is a new drawing. */
export function onDrawing(fn) {
  listeners.add(fn);
  fn();
}

try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  const good = Array.isArray(saved) && saved.length && saved.length < 60 && saved.every((s) => Array.isArray(s) && s.length > 1 && s.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)));
  if (good) Object.assign(drawing, { strokes: saved, own: true });
} catch {
  // no drawing yet
}
