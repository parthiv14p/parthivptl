import gsap from 'gsap';

/**
 * THE EDGE between the idea (black) and the real thing (yellow). It cuts the yellow page to a shape, so
 * everything it passes becomes real, or becomes a drawing again. It follows the pointer, and it is a string:
 * its middle comes late and swings. On a phone it lies from side to side instead of from top to bottom.
 */
const CAP = (v, m) => Math.max(-m, Math.min(m, v));
const PHONE = 832;

export function createEdge(hero, real, grip) {
  // open: 0 all black, 1 at its place. sweep: 1 he is a drawing. by: where the visitor wants it, -1..1
  const s = { open: 1, sweep: 0, by: 0, at: null, bend: 0, speed: 0 };
  const scroll = { grow: 0 }; // 1: all yellow. Only the scroll moves this one
  let w = 1;
  let h = 1;
  let flat = false;
  let last = '';
  let items = [];

  const place = () => {
    const span = flat ? h * 0.3 : w * 0.31;
    const goal = (flat ? h * 0.585 : w * (w < h ? 0.52 : 0.622)) + s.by * span - s.sweep * (flat ? h * 0.42 : w * 0.33);
    const shut = flat ? -h * 0.25 : -w * 0.25;
    return shut + (goal - shut) * s.open + scroll.grow * (flat ? h : w) * 1.15;
  };
  /** A point of the edge. k: 0..1 along it. */
  const point = (k) => {
    const bow = Math.sin(Math.PI * k) * s.bend;
    return flat ? [w * k, s.at + (0.5 - k) * w * 0.25 + bow] : [s.at + (0.5 - k) * h * 0.2 + bow, h * k];
  };
  const isBlack = (x, y) => (flat ? y > point(x / w)[1] : x > point(y / h)[0]);

  const cut = () => {
    const p = [];
    for (let i = 0; i <= 26; i += 1) p.push(point(-0.03 + (i / 26) * 1.06));
    p.push(...(flat ? [[w + 60, -60], [-60, -60]] : [[-60, h + 60], [-60, -60]]));
    const shape = `polygon(${p.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`;
    if (shape === last) return;
    last = shape;
    real.style.clipPath = shape;
    const [x, y] = point(flat ? 0.8 : 0.9);
    grip.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    // The header lies over both sides: each of its words takes the colour that can be read there
    items.forEach((i) => {
      const black = isBlack(i.x, i.y);
      if (black !== i.black) {
        i.black = black;
        i.el.classList.toggle('is-lit', black);
      }
    });
  };
  const resize = () => {
    w = hero.clientWidth;
    h = hero.offsetHeight;
    flat = w < PHONE;
    s.at = place();
    last = '';
    items = [...document.querySelectorAll('[data-header] :is(.brand-mark, .nav-link, .talk, .burger)')].map((el) => {
      const b = el.getBoundingClientRect();
      return { el, x: b.left + b.width / 2, y: b.top + b.height / 2, black: null };
    }).filter((i) => i.x > 0);
    cut();
  };

  return {
    s,
    scroll,
    resize,
    get flat() { return flat; },
    /** Once per frame. dt in seconds. */
    frame(dt) {
      const goal = place();
      const move = goal - s.at;
      s.at = goal;
      s.speed += (-s.bend * 130 - s.speed * 8.5) * dt;
      s.bend = CAP(s.bend + s.speed * dt - move * 0.62, 170);
      if (Math.abs(s.bend) < 0.05 && Math.abs(s.speed) < 1) { s.bend = 0; s.speed = 0; }
      cut();
    },
    /** The grip: drag it on a phone, or use the arrow keys. */
    hold(onMove) {
      let held = false;
      grip.addEventListener('pointerdown', (e) => { held = true; try { grip.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer */ } });
      ['pointerup', 'pointercancel'].forEach((n) => grip.addEventListener(n, () => { held = false; }));
      grip.addEventListener('pointermove', (e) => {
        if (held && flat) onMove(CAP((e.clientY / h - 0.585) / 0.3, 1));
      });
      let key = 0;
      grip.addEventListener('keydown', (e) => {
        const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
        if (!d) return;
        e.preventDefault();
        key = CAP(key + d * 0.25, 1);
        onMove(key);
      });
    },
    /** Now and then he turns into the drawing and back, so everyone sees that it can move. */
    show(free) {
      if (!free()) return;
      gsap.timeline().to(s, { sweep: 1, duration: 1.5, ease: 'power3.inOut' }).to(s, { sweep: 0, duration: 1.5, ease: 'back.out(1.2)' }, '+=0.7');
    },
  };
}
