/**
 * PATAN. The real time in Patan, the colour of the sky there for the top bar and the phone menu
 * (menu.js), and the 11:11 heart.
 */
const KEYS = [
  // hour, sky top, sky bottom, ink, paper (text on ink), sun or moon, tint on the photo, how much
  [0, '#070b22', '#16224f', '#fec504', '#0a1030', '#f3f0dc', '#2a3a86', 0.5],
  [4.6, '#0c1030', '#2a2c66', '#fec504', '#0a1030', '#f3f0dc', '#2a3a86', 0.5],
  [5.7, '#4b3a78', '#e58a7c', '#fff4dc', '#2a1c5e', '#ffd9a8', '#a5607a', 0.34],
  [5.95, '#73508a', '#f3a184', '#0d0d0d', '#ffd98a', '#ffe9b8', '#c87a6a', 0.26],
  [6.8, '#ff9d7a', '#ffd98a', '#0d0d0d', '#ffc98a', '#fff0c2', '#ff8a4d', 0.16],
  [9, '#ffd84a', '#ffc400', '#0d0d0d', '#fec504', '#fff6d6', '#ffffff', 0],
  [15.8, '#fec504', '#ffc400', '#0d0d0d', '#fec504', '#fff3c4', '#ffffff', 0],
  [18.3, '#f2552c', '#ffb02e', '#0d0d0d', '#ffb02e', '#ffe08a', '#ff7a35', 0.36],
  [19.1, '#a13a5c', '#f0713f', '#0d0d0d', '#ff9a4a', '#ffc87a', '#c0504e', 0.42],
  [19.4, '#7c2f66', '#d9583f', '#fff4dc', '#5a1f55', '#ffc87a', '#8a4070', 0.46],
  [20.4, '#2a1c5e', '#a83f68', '#fff4dc', '#2a1c5e', '#ffe2b0', '#5a3a86', 0.48],
  [22, '#0a1030', '#1d2c66', '#fec504', '#0a1030', '#f3f0dc', '#2a3a86', 0.5],
  [24, '#070b22', '#16224f', '#fec504', '#0a1030', '#f3f0dc', '#2a3a86', 0.5],
].map(([h, ...c]) => [h, ...c.map((v) => (typeof v === 'string' ? [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)) : v))]);

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t);
const css = (c, a = 1) => `rgb(${c.map(Math.round).join(' ')} / ${a})`;
const wrap = (h) => ((h % 24) + 24) % 24;
const SUNRISE = 5.6;
const SUNSET = 19.5;

function patanNow() {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const n = (t) => Number(p.find((x) => x.type === t).value);
  return n('hour') + n('minute') / 60 + n('second') / 3600;
}

const clockText = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
export const patanClock = () => clockText(patanNow());
/** 11:11, one minute twice a day. To see it at any other time: /?show=heart */
const wish = new URLSearchParams(window.location.search).get('show') === 'heart';
export const isEleven = (time) => wish || time === '11:11' || time === '23:11';

function colours(h) {
  let i = 1;
  while (i < KEYS.length - 1 && h > KEYS[i][0]) i += 1;
  const [a, b] = [KEYS[i - 1], KEYS[i]];
  const t = clamp((h - a[0]) / (b[0] - a[0]));
  const [top, bot, ink, paper, sun, tint, amount] = a.slice(1).map((v, n) => lerp(v, b[n + 1], t));
  return { top, bot, ink, paper, sun, tint, amount };
}

/** The sky over Patan at this moment, for the top bar and the phone menu (menu.js). */
export function skyNow() {
  const h = patanNow();
  const c = colours(h);
  const day = h > SUNRISE && h < SUNSET;
  const u = day ? (h - SUNRISE) / (SUNSET - SUNRISE) : (h >= SUNSET ? h - SUNSET : h + 24 - SUNSET) / (24 - SUNSET + SUNRISE);
  return { time: clockText(h), top: css(c.top), bottom: css(c.bot), ink: css(c.ink), sun: css(c.sun), x: u, y: Math.sin(Math.PI * u) };
}

/** The small clock in the hero. The heart needs the room of the last two words. */
export function initClock(hero) {
  const clocks = document.querySelectorAll('[data-clock]');
  const notes = document.querySelectorAll('[data-clock-note]');
  let shown = '';
  const tick = () => {
    const label = patanClock();
    if (label === shown) return;
    shown = label;
    clocks.forEach((n) => { n.textContent = label; });
    notes.forEach((n) => { n.textContent = isEleven(label) ? 'in Patan' : 'in Patan, right now'; });
    hero.classList.toggle('is-eleven', isEleven(label));
  };
  tick();
  setInterval(tick, 1000);
}
