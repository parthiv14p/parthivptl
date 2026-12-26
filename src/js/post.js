import { calm, phone, prepare } from './quality.js';
import gsap from 'gsap';
import { motionReduced } from './motion.js';

/**
 * CONTACT: a letter on the table and a paper plane in the air. The plane chases the
 * pointer. When the message has been sent, the letter itself folds into a plane
 * (plane.js) and flies away; sendLetter() resolves when it is gone.
 */
let flight = null;

export function initPost() {
  const post = document.querySelector('[data-post]');
  if (!post || motionReduced()) return;
  let made = null;
  const start = () => { made ??= build(post).then((f) => { flight = f; }).catch(() => {}); return made; };
  prepare(start);
  new IntersectionObserver(
    ([entry], io) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      start();
    },
    { rootMargin: '80% 0px' }
  ).observe(post);
}

export function sendLetter(letter) {
  return flight ? flight.send(letter) : Promise.resolve();
}

/** The written letter as a picture, for the 3D sheet. */
function drawLetter(w, h, { name, needs, idea, email }) {
  const c = document.createElement('canvas');
  const k = 2;
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  const ctx = c.getContext('2d');
  ctx.scale(k, k);
  ctx.fillStyle = '#fffdf6';
  ctx.fillRect(0, 0, w, h);
  const size = Math.min(34, w * 0.052);
  const line = size * 1.62;
  ctx.fillStyle = 'rgb(34 87 230 / 0.2)';
  for (let y = line * 1.6; y < h; y += line) ctx.fillRect(0, y, w, 1.5);
  ctx.textBaseline = 'alphabetic';
  let x = size * 1.6;
  let y = line * 2.6 - size * 0.35;
  const max = w - size * 1.6;
  const write = (text, font, color) => {
    ctx.font = font;
    ctx.fillStyle = color;
    text.split(/\s+/).filter(Boolean).forEach((word) => {
      const ww = ctx.measureText(`${word} `).width;
      if (x + ww > max && x > size * 1.7) {
        x = size * 1.6;
        y += line;
      }
      if (y < h - 8) ctx.fillText(word, x, y);
      x += ww;
    });
  };
  const plain = [`500 ${size}px "Space Grotesk", sans-serif`, '#0d0d0d'];
  const pen = [`italic 600 ${size * 1.18}px "Cormorant Garamond", serif`, '#2257e6'];
  write('Hi Parthiv, I\u2019m', ...plain);
  write(name, ...pen);
  if (needs) {
    write('and I need', ...plain);
    write(needs, ...pen);
  }
  x = size * 1.6;
  y += line;
  write('The idea is', ...plain);
  write(idea, ...pen);
  x = size * 1.6;
  y += line;
  write('Write back to me at', ...plain);
  write(email, ...pen);
  return c;
}

async function build(post) {
  const canvas = post.querySelector('[data-post-canvas]');
  const sheet = post.querySelector('[data-contact-form]');
  const [THREE, { createStage }, { createPlane }] = await Promise.all([import('three'), import('./stage3d.js'), import('./plane.js')]);
  const { CanvasTexture, InstancedMesh, CapsuleGeometry, MeshBasicMaterial, Matrix4, Vector3, Quaternion, SRGBColorSpace } = THREE;
  const stage = createStage(canvas, { dpr: phone ? 1.5 : 1.75, fov: 20, vivid: true });
  new ResizeObserver(() => stage.resize()).observe(canvas);

  // The pilot
  const span = Math.max(92, Math.min(170, window.innerWidth * 0.085));
  const pilot = createPlane(span, span * 1.35);
  pilot.setFold(1, 1, 1);
  stage.scene.add(pilot.group);

  // Its dashed trail
  const DASHES = 34;
  const trail = new InstancedMesh(new CapsuleGeometry(1.7, 13, 4, 8), new MeshBasicMaterial({ color: '#0d0d0d' }), DASHES);
  trail.frustumCulled = false;
  stage.scene.add(trail);
  const dash = Array.from({ length: DASHES }, () => ({ p: new Vector3(0, -1e5, 0), a: 0, age: 1 }));
  let next = 0;

  const s = { x: -stage.size.w * 0.6, y: 0, a: 0, bank: 0, speed: 5.4 };
  const mouse = { x: 0, y: 0, live: false };
  post.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left - r.width / 2;
    mouse.y = r.height / 2 - (e.clientY - r.top);
    mouse.live = !e.target.closest('[data-contact-form]');
  }, { passive: true });
  post.addEventListener('pointerleave', () => { mouse.live = false; });

  const F = new Vector3();
  const U = new Vector3();
  const R = new Vector3();
  const M = new Matrix4();
  const Q = new Quaternion();
  const one = new Vector3(1, 1, 1);
  const axis = new Vector3(0, 0, 1);
  /** Points the nose along (fx, fy) in the screen, wings tilted by bank. */
  const steer = (group, fx, fy, fz, bank) => {
    F.set(fx, fy, fz).normalize();
    U.set(-fy * bank, fx * bank, 1).normalize();
    // Show some of the top and some of the side
    U.y += 0.55;
    R.crossVectors(F, U).normalize();
    U.crossVectors(R, F).normalize();
    M.makeBasis(R, F, U);
    group.quaternion.setFromRotationMatrix(M);
  };

  let sending = null;
  let travelled = 0;
  const tick = (time, delta) => {
    const dt = Math.min(delta, 40) / 16.667;
    const { w, h } = stage.size;
    // Where to? The pointer, or a lazy figure of eight over the title
    const tx = mouse.live ? mouse.x : Math.cos(time * 0.42) * w * 0.4;
    const ty = mouse.live ? mouse.y : h * 0.2 + Math.sin(time * 0.84) * h * 0.2;
    const want = Math.atan2(ty - s.y, tx - s.x);
    let diff = Math.atan2(Math.sin(want - s.a), Math.cos(want - s.a));
    diff = Math.max(-0.052, Math.min(0.052, diff * 0.07));
    s.a += diff * dt;
    s.bank += (diff * 15 - s.bank) * 0.07 * dt;
    const far = Math.min(1, Math.hypot(tx - s.x, ty - s.y) / 500);
    s.speed += (4.2 + far * 5.5 - s.speed) * 0.05;
    const vx = Math.cos(s.a) * s.speed * dt;
    const vy = Math.sin(s.a) * s.speed * dt;
    s.x += vx;
    s.y += vy;
    pilot.group.position.set(s.x, s.y, 120 + Math.sin(time * 1.3) * 50);
    steer(pilot.group, Math.cos(s.a), Math.sin(s.a), Math.sin(time * 1.1) * 0.22, s.bank);

    travelled += Math.hypot(vx, vy);
    if (travelled > 27) {
      travelled = 0;
      const d = dash[next];
      next = (next + 1) % DASHES;
      d.p.set(s.x - Math.cos(s.a) * span * 0.75, s.y - Math.sin(s.a) * span * 0.75, 60);
      d.a = s.a - Math.PI / 2;
      d.age = 0;
    }
    dash.forEach((d, i) => {
      d.age = Math.min(1, d.age + 0.0052 * dt);
      Q.setFromAxisAngle(axis, d.a);
      const k = d.age >= 1 ? 0 : Math.min(1, (1 - d.age) * 2.5);
      M.compose(d.p, Q, one.set(k, k, k));
      trail.setMatrixAt(i, M);
    });
    trail.instanceMatrix.needsUpdate = true;
    sending?.();
    stage.render();
  };
  await stage.ready();
  const fly = calm(tick);
  new IntersectionObserver(([entry]) => {
    gsap.ticker.remove(fly);
    if (entry.isIntersecting) gsap.ticker.add(fly);
  }).observe(canvas);

  const send = (letter) =>
    new Promise((done) => {
      const r = sheet.getBoundingClientRect();
      const c = canvas.getBoundingClientRect();
      const w = sheet.offsetWidth;
      const h = sheet.offsetHeight;
      const texture = new CanvasTexture(drawLetter(w, h, letter));
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = 8;
      const paper = createPlane(w, h, texture);
      stage.scene.add(paper.group);
      const st = { a: 0, b: 0, c: 0, x: r.left + r.width / 2 - c.left - c.width / 2, y: c.height / 2 - (r.top + r.height / 2 - c.top), z: 0, scale: 1, rx: 0, ry: 0, rz: gsap.getProperty(sheet, 'rotation') * (-Math.PI / 180) || -0.02, go: 0 };
      const home = { ...st };
      canvas.style.zIndex = 5;
      sending = () => {
        const g = paper.group;
        paper.setFold(st.a, st.b, st.c);
        g.scale.setScalar(st.scale);
        if (!st.go) {
          g.position.set(st.x, st.y, st.z);
          g.rotation.set(st.rx, st.ry, st.rz);
          return;
        }
        // One loop, then away over the top right corner
        const { w: W, h: H } = stage.size;
        const path = (p) => {
          const loop = Math.min(1, p / 0.62) * Math.PI * 2;
          const out = Math.max(0, (p - 0.5) / 0.5);
          const R0 = Math.min(W * 0.2, H * 0.24);
          return [st.x + Math.sin(loop) * R0 * (1 - out * 0.3) + p * W * 0.06 + out * out * W * 0.75, st.y + (1 - Math.cos(loop)) * R0 + out * out * H * 0.75, 160 + p * 300];
        };
        const at = path(st.go);
        const to = path(st.go + 0.004);
        g.position.set(...at);
        const [fx, fy] = [to[0] - at[0], to[1] - at[1]];
        const len = Math.hypot(fx, fy) || 1;
        steer(g, fx / len, fy / len, 0.12, 0.5);
      };
      sending();
      sheet.style.visibility = 'hidden';
      gsap
        .timeline({
          onComplete: () => {
            sending = null;
            stage.scene.remove(paper.group);
            texture.dispose();
            canvas.style.zIndex = '';
            sheet.style.visibility = '';
            done();
          },
        })
        .to(st, { rz: 0, rx: -0.42, z: 80, duration: 0.45, ease: 'power2.out' }, 0)
        .to(st, { a: 1, duration: 0.6, ease: 'power2.inOut' }, 0.2)
        .to(st, { b: 1, duration: 0.55, ease: 'power2.inOut' }, 0.72)
        .to(st, { c: 1, duration: 0.55, ease: 'power2.inOut' }, 1.2)
        .to(st, { rx: -0.95, ry: 0.5, rz: -1.2, scale: 0.52, y: home.y + 20, duration: 0.55, ease: 'power2.inOut' }, 1.3)
        // Pull back, then throw
        .to(st, { x: home.x - 90, y: home.y - 50, duration: 0.32, ease: 'power2.out' }, 1.85)
        .to(st, { go: 1, duration: 1.9, ease: 'power1.in' }, 2.15);
    });

  return { send };
}
