import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motionReduced } from './motion.js';
import { breathe, phone as small, prepare } from './quality.js';

const TONES = {
  gold: ['#fec504', '#0d0d0d'],
  sky: ['#6fcdf6', '#0d0d0d'],
  white: ['#f7f5ee', '#0d0d0d'],
  green: ['#1c8f4e', '#ffffff'],
  ink: ['#1b1b20', '#f7f5ee'],
  pink: ['#ffb39c', '#0d0d0d'],
  red: ['#d81f0a', '#ffffff'],
};
const GAP = 1.07;

/**
 * MY STACK: a keyboard. Every key is a tool; pressing it (mouse, finger, Tab key or the
 * real keyboard) shows what it is for. One key should not be pressed.
 * Without WebGL the list of buttons in the markup is shown instead.
 */
export function initKeyboard() {
  const section = document.querySelector('#skills');
  const canvas = section?.querySelector('[data-keys-canvas]');
  if (!canvas) return;
  const buttons = Array.from(section.querySelectorAll('.key-btn'));
  const nameEl = section.querySelector('[data-key-name]');
  const noteEl = section.querySelector('[data-key-note]');
  const tell = (name, note) => {
    if (nameEl.textContent === name) return;
    nameEl.textContent = name;
    noteEl.textContent = note;
    if (!motionReduced()) gsap.fromTo([nameEl, noteEl], { y: 14, opacity: 0.2 }, { y: 0, opacity: 1, duration: 0.35, stagger: 0.04, ease: 'power3.out', overwrite: true });
  };
  if (window.matchMedia('(pointer: coarse)').matches) noteEl.textContent = 'Tap any of them. One is a trap.';
  // Set right away, so the page does not change its height when the 3D board arrives
  section.classList.add('is-3d');
  const flat = () => {
    section.classList.remove('is-3d');
    ScrollTrigger.refresh();
  };
  let board = null;
  let made = null;
  const start = () => { made ??= build(section, canvas, buttons, tell).then((b) => { board = b; }).catch(flat); return made; };
  prepare(start);
  buttons.forEach((btn, i) => {
    const go = () => {
      tell(btn.textContent, btn.dataset.note);
      board?.tap(i);
    };
    btn.addEventListener('focus', go);
    btn.addEventListener('click', go);
  });

  new IntersectionObserver(
    ([entry], io) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      start();
    },
    { rootMargin: '90% 0px' }
  ).observe(section);
}

/** The logos live as <symbol>s in the page; turn one into an image a canvas can draw. */
function logo(id) {
  const symbol = document.getElementById(id);
  const defs = document.querySelector('.ui-sprite defs');
  const box = symbol.getAttribute('viewBox');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="160" height="160" viewBox="${box}" fill="${symbol.getAttribute('fill') || 'currentColor'}">${defs?.outerHTML || ''}${symbol.innerHTML}</svg>`;
  return new Promise((done) => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => done(null);
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

async function build(section, canvas, buttons, tell) {
  const still = motionReduced();
  const [THREE, { createStage }, { RoundedBoxGeometry }] = await Promise.all([import('three'), import('./stage3d.js'), import('three/examples/jsm/geometries/RoundedBoxGeometry.js')]);
  await document.fonts?.load('900 60px "Big Shoulders Display"');
  const stage = createStage(canvas, { dpr: small ? 1.5 : 1.75, fov: 22, floor: '#2257e6', vivid: true });
  if (small) await breathe();
  const { Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, PlaneGeometry, CanvasTexture, SRGBColorSpace, BufferAttribute, Vector2, Vector3, Raycaster, Quaternion } = THREE;

  // A phone leaves out the clear coat, which nobody can see on keys this small, and the finest corners
  const solid = ({ clearcoat, clearcoatRoughness, ...look }) => (small ? new MeshStandardMaterial(look) : new MeshPhysicalMaterial({ ...look, ...(clearcoat && { clearcoat }), ...(clearcoatRoughness && { clearcoatRoughness }) }));
  const ROUND = small ? 3 : 5;

  const rig = new Group();
  stage.scene.add(rig);

  // A cap: wide at the bottom, narrow at the top, darker towards its base
  const capCache = new Map();
  const capGeometry = (u) => {
    if (capCache.has(u)) return capCache.get(u);
    const w = u * GAP - (GAP - 1);
    const geo = new RoundedBoxGeometry(w, 1, 0.56, ROUND, 0.12);
    const p = geo.attributes.position;
    const shade = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i += 1) {
      const t = p.getZ(i) / 0.56 + 0.5;
      const cut = 0.13 * t;
      p.setX(i, p.getX(i) * ((w - cut) / w));
      p.setY(i, p.getY(i) * (1 - cut) + 0.025 * t);
      shade.fill(0.42 + 0.58 * Math.min(1, t * 1.5), i * 3, i * 3 + 3);
    }
    geo.setAttribute('color', new BufferAttribute(shade, 3));
    geo.computeVertexNormals();
    capCache.set(u, geo);
    return geo;
  };

  const legend = (u, draw) => {
    const c = document.createElement('canvas');
    c.height = 256;
    c.width = Math.round((256 * (u * GAP - (GAP - 1) - 0.16)) / 0.84);
    const ctx = c.getContext('2d');
    const texture = new CanvasTexture(c);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    const paint = (fn) => {
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fn(ctx, c.width, c.height);
      texture.needsUpdate = true;
    };
    paint(draw);
    const h = 0.84;
    const mesh = new Mesh(new PlaneGeometry(u * GAP - (GAP - 1) - 0.16, h), new MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    mesh.position.set(0, 0.025, 0.284);
    return { mesh, paint };
  };
  const fit = (ctx, text, size, max) => {
    ctx.font = `900 ${size}px "Big Shoulders Display", Impact, sans-serif`;
    const w = ctx.measureText(text).width;
    if (w > max) ctx.font = `900 ${(size * max) / w}px "Big Shoulders Display", Impact, sans-serif`;
    ctx.fillText(text, ctx.canvas.width / 2, ctx.__y);
  };

  let fresh = false; // a key got a new text
  const icons = await Promise.all(buttons.map((b) => logo(b.dataset.icon)));
  const keys = [];
  const addKey = (u, tone, draw, data) => {
    const [bg] = TONES[tone];
    const group = new Group();
    const cap = new Mesh(capGeometry(u), solid({ color: bg, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.35, envMapIntensity: 0.28, vertexColors: true, emissive: bg, emissiveIntensity: tone === 'ink' ? 0.05 : 0.26 }));
    const face = legend(u, draw);
    group.add(cap, face.mesh);
    rig.add(group);
    const key = { u, group, cap, face, home: new Vector3(), press: 0, vel: 0, down: false, hover: 0, fly: null, ox: 0, oy: 0, oz: 0, rx: 0, ry: 0, rz: 0, ...data };
    cap.userData.key = key;
    keys.push(key);
    return key;
  };
  const caps = [];
  for (let i = 0; i < buttons.length; i += 1) {
    const b = buttons[i];
    if (small && i % 4 === 0) await breathe();
    caps.push(addKey(1, b.dataset.tone, (ctx, w, h) => {
      if (icons[i]) ctx.drawImage(icons[i], w / 2 - 58, 26, 116, 116);
      ctx.fillStyle = TONES[b.dataset.tone][1];
      ctx.__y = h * 0.78;
      fit(ctx, b.dataset.key.toUpperCase(), 66, w - 18);
    }, { btn: b }));
  }
  const bomb = addKey(2, 'red', (ctx, w, h) => {
    ctx.fillStyle = '#fff';
    ctx.__y = h * 0.33;
    fit(ctx, 'DO NOT', 112, w - 40);
    ctx.__y = h * 0.74;
    fit(ctx, 'PRESS', 112, w - 40);
  }, { bomb: true });
  const space = addKey(window.innerWidth < 832 ? 4 : 8, 'white', () => {}, { space: true });
  const spaceText = (text) => {
    fresh = true;
    space.face.paint((ctx, w, h) => {
      ctx.fillStyle = '#0d0d0d';
      ctx.__y = h * 0.53;
      fit(ctx, text.toUpperCase(), 150, w - 80);
    });
  };
  spaceText('hello');

  // Places: 8 across on a desk, 4 across on a phone
  const phone = window.innerWidth < 832;
  const COLS = phone ? 4 : 8;
  const order = phone ? [...caps, bomb, space] : [...caps.slice(0, 14), bomb, ...caps.slice(14), space];
  let cx = 0;
  let cy = 0;
  order.forEach((key) => {
    if (cx + key.u > COLS) {
      cx = 0;
      cy += 1;
    }
    key.home.set((cx + key.u / 2 - COLS / 2) * GAP, -cy * GAP, 0);
    cx += key.u;
  });
  const ROWS = cy + 1;
  keys.forEach((k) => { k.home.y += ((ROWS - 1) / 2) * GAP; });
  const W = COLS * GAP + 0.5;
  const H = ROWS * GAP + 0.5;
  const body = new Mesh(new RoundedBoxGeometry(W, H, 0.6, ROUND, 0.26), solid({ color: '#f1ecdd', roughness: 0.5, clearcoat: 0.3, envMapIntensity: 0.6, emissive: '#f1ecdd', emissiveIntensity: 0.12 }));
  body.position.z = -0.52;
  const plate = new Mesh(new RoundedBoxGeometry(W - 0.34, H - 0.34, 0.1, 4, 0.05), solid({ color: '#15151a', roughness: 0.8 }));
  plate.position.z = -0.25;
  rig.add(body, plate);

  const s = { rx: still ? -0.72 : -1.25, ry: 0, rz: still ? 0 : 0.35, y: 0, tx: 0, ty: 0, x: 0, yy: 0 };
  let unit = 100;
  const measure = () => {
    stage.resize();
    const { w, h } = stage.size;
    unit = phone ? Math.min((w * 0.94) / W, (h * 0.485) / (H * 0.8)) : Math.min((w * 0.8) / W, (h * 0.555) / (H * 0.86));
    s.y = phone ? -h * 0.08 : -h * 0.125;
  };
  measure();
  await stage.ready();

  const inv = new Quaternion();
  const off = new Vector3();
  let last = '';
  const place = (time) => {
    if (small) {
      // Nothing moved: keep the picture. So the page scrolls past a still board for free
      let sum = `${unit.toFixed(2)} ${s.y.toFixed(1)} ${s.rx.toFixed(4)} ${s.rz.toFixed(4)} ${s.x.toFixed(3)} ${s.yy.toFixed(3)}`;
      keys.forEach((k) => { sum += ` ${(k.press + k.ox * 3 + k.oy * 7 + k.oz * 11 + k.rx * 13 + k.ry * 17).toFixed(3)}`; });
      if (sum === last && !fresh) return;
      last = sum;
      fresh = false;
    }
    rig.scale.setScalar(unit);
    rig.position.set(0, s.y, 0);
    rig.rotation.set(s.rx + s.yy * 0.12, s.x * 0.2, s.rz - s.x * 0.03);
    rig.updateMatrixWorld();
    inv.copy(rig.quaternion).invert();
    keys.forEach((k, i) => {
      const wave = still || small ? 0 : Math.sin(time * 1.5 - k.home.x * 0.55 + k.home.y * 0.4) * 0.018;
      off.set(k.ox, k.oy, k.oz).applyQuaternion(inv);
      k.group.position.set(k.home.x + off.x, k.home.y + off.y, wave + k.hover * 0.07 - k.press * 0.27 + off.z);
      k.group.rotation.set(k.rx, k.ry, k.rz);
    });
    stage.render();
  };

  /* Pressing */
  const tap = (key) => {
    key.vel += 0.32;
    if (key.btn) {
      spaceText(key.btn.textContent);
      section.querySelectorAll('.is-active').forEach((b) => b.classList.remove('is-active'));
      key.btn.classList.add('is-active');
    }
    // A ripple through the neighbours
    if (!still) keys.forEach((k) => {
      const d = k.home.distanceTo(key.home);
      if (k !== key && d < 3) gsap.delayedCall(d * 0.055, () => { k.vel += 0.1 / d; });
    });
  };
  let flying = false;
  const explode = () => {
    if (flying) return;
    flying = true;
    tell('Told you.', 'Now I have to put all of them back.');
    keys.forEach((k) => {
      const a = Math.random() * Math.PI * 2;
      k.fly = { t: 0, vx: k.home.x * 1.3 + Math.cos(a) * 2.4, vy: 7.5 + Math.random() * 5.5, vz: 1.5 + Math.random() * 5, wx: (Math.random() - 0.5) * 13, wy: (Math.random() - 0.5) * 13, wz: (Math.random() - 0.5) * 9 };
    });
    gsap.fromTo(s, { rz: 0.07 }, { rz: 0, duration: 1.1, ease: 'elastic.out(1.2, 0.18)' });
    gsap.delayedCall(1.75, () => {
      spaceText('sorry');
      let left = keys.length;
      gsap.utils.shuffle([...keys]).forEach((k, i) => {
        k.fly = null;
        // Come back from above
        k.ox = (Math.random() - 0.5) * 6;
        k.oy = 9 + Math.random() * 4;
        k.oz = 3;
        gsap.to(k, { ox: 0, oy: 0, oz: 0, rx: 0, ry: 0, rz: 0, duration: 0.75, delay: i * 0.045, ease: 'power3.in', onComplete: () => { k.vel += 0.24; left -= 1; if (!left) flying = false; } });
      });
    });
  };
  const hit = (key) => {
    if (key.bomb) {
      tap(key);
      if (still) tell('Told you.', 'With motion on, this one is more fun.');
      else gsap.delayedCall(0.09, explode);
    } else if (key.space) {
      tap(key);
      tell('Space', 'Good design needs a lot of it.');
      spaceText(' ');
    } else {
      tap(key);
      tell(key.btn.textContent, key.btn.dataset.note);
    }
    if (still) {
      key.vel = 0;
      place(0);
    }
  };

  const ray = new Raycaster();
  const at = new Vector2();
  const solids = keys.map((k) => k.cap);
  const pick = (e) => {
    const r = canvas.getBoundingClientRect();
    at.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(at, stage.camera);
    return ray.intersectObjects(solids, false)[0]?.object.userData.key || null;
  };
  let over = null;
  canvas.addEventListener('pointermove', (e) => {
    s.tx = (e.clientX / window.innerWidth - 0.5) * 2;
    s.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    if (e.pointerType !== 'mouse' || flying) return;
    over = pick(e);
    canvas.style.cursor = over ? 'pointer' : '';
  }, { passive: true });
  canvas.addEventListener('pointerleave', () => { over = null; s.tx = 0; s.ty = 0; });
  let start = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') {
      const k = pick(e);
      if (k && !flying) hit(k);
    } else start = { x: e.clientX, y: e.clientY };
  });
  // On touch a press counts only when the finger did not scroll
  canvas.addEventListener('pointerup', (e) => {
    if (!start) return;
    const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    start = null;
    const k = moved < 12 && !flying && pick(e);
    if (k) hit(k);
  });

  const api = { tap: (i) => { tap(caps[i]); if (still) { caps[i].vel = 0; place(0); } } };
  if (still) {
    place(0);
    new ResizeObserver(() => { measure(); place(0); }).observe(canvas);
    return api;
  }
  new ResizeObserver(() => { measure(); fresh = true; }).observe(canvas);

  // The real keyboard. X, R, C and digits already do something on this site
  let visible = false;
  window.addEventListener('keydown', (e) => {
    if (!visible || flying || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !/^[abd-qs-wyz]$/i.test(e.key)) return;
    if (e.target.closest?.('input, textarea, select, dialog, [contenteditable]')) return;
    hit(caps['abdefghijklmnopqstuvwyz'.indexOf(e.key.toLowerCase()) % caps.length]);
  });

  // Entrance: the board tips up and the keys rain into it
  keys.forEach((k) => { k.oy = 11 + Math.random() * 5; k.ox = (Math.random() - 0.5) * 4; k.rx = Math.random() * 3; k.ry = Math.random() * 3; });
  let entered = false;
  const enter = () => {
    entered = true;
    gsap.to(s, { rx: -0.72, rz: 0, duration: 1.5, ease: 'power3.out' });
    keys.forEach((k) => {
      const d = 0.15 + (k.home.x / COLS + 0.6) * 0.6 + Math.random() * 0.2;
      gsap.to(k, { ox: 0, oy: 0, oz: 0, rx: 0, ry: 0, rz: 0, duration: 0.7, delay: d, ease: 'power2.in', onComplete: () => { k.vel += 0.26; } });
    });
  };

  const tick = (time, delta) => {
    const dt = Math.min(delta, 40) / 16.667;
    s.x += (s.tx - s.x) * 0.07;
    s.yy += (s.ty - s.yy) * 0.07;
    keys.forEach((k) => {
      k.hover += ((k === over ? 1 : 0) - k.hover) * 0.25;
      k.vel = (k.vel - k.press * 0.16 * dt) * 0.8 ** dt;
      k.press = Math.max(-0.35, Math.min(1, k.press + k.vel * dt));
      if (!k.fly) return;
      const f = k.fly;
      const sec = delta / 1000;
      f.t += sec;
      k.ox = f.vx * f.t;
      k.oy = f.vy * f.t - 9.5 * f.t * f.t;
      k.oz = f.vz * f.t;
      k.rx += f.wx * sec;
      k.ry += f.wy * sec;
      k.rz += f.wz * sec;
    });
    place(time);
  };
  new IntersectionObserver(([entry]) => {
    gsap.ticker.remove(tick);
    visible = entry.isIntersecting;
    if (visible) gsap.ticker.add(tick);
  }).observe(canvas);
  new IntersectionObserver(
    ([entry], io) => {
      if (!entry.isIntersecting || entered) return;
      io.disconnect();
      enter();
    },
    { threshold: 0.35 }
  ).observe(canvas);
  return api;
}
