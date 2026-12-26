import gsap from 'gsap';
import { patanClock } from './patan.js';
import { phone as small } from './quality.js';

/**
 * WHAT I DO: one phone, four services. Scrolling turns the phone round once per service;
 * while its back is showing, the screen inside changes. The colour behind it slides up with it.
 * Only transforms move. With motion off the words simply switch the screen.
 */
export function initPhone(getLenis, reduced) {
  const section = document.querySelector('#capabilities');
  const phone = section?.querySelector('[data-tel-phone]');
  if (!phone) return;
  const words = gsap.utils.toArray('[data-tel-word]', section);
  const notes = gsap.utils.toArray('[data-tel-note]', section);
  const screens = gsap.utils.toArray('[data-tel-screen]', section);
  const walls = gsap.utils.toArray('[data-tel-wall]', section);
  const N = words.length;

  // The edge of the phone: thin slices between the front and the back
  const slices = document.createDocumentFragment();
  const SLICES = small ? 5 : 9;
  for (let i = 0; i < SLICES; i += 1) {
    const slice = document.createElement('i');
    slice.className = 'tel-slice';
    slice.style.setProperty('--n', String(i / (SLICES - 1) - 0.5));
    slices.append(slice);
  }
  phone.prepend(slices);

  const clock = section.querySelector('[data-tel-clock]');
  const tick = () => { clock.textContent = patanClock(); };
  tick();
  setInterval(tick, 15000);

  const header = document.querySelector('[data-header]');
  let active = -1;
  const show = (i) => {
    if (i === active) return;
    active = i;
    words.forEach((el, n) => { el.classList.toggle('is-on', n === i); el.setAttribute('aria-pressed', String(n === i)); });
    [notes, screens].forEach((set) => set.forEach((el, n) => { el.classList.toggle('is-on', n === i); el.inert = n !== i; }));
    // The header takes the light tone when the wall behind it is not yellow
    section.dataset.liveTone = i === 2 ? 'gold' : 'paper';
    const box = section.getBoundingClientRect();
    const line = window.innerHeight * 0.45;
    if (box.top <= line && box.bottom > line) header?.setAttribute('data-theme-tone', section.dataset.liveTone);
  };
  show(0);

  if (reduced) {
    words.forEach((el, i) => el.addEventListener('click', () => {
      show(i);
      gsap.set(walls, { yPercent: (n) => (n <= i ? 0 : 100) });
    }));
    gsap.set(walls.slice(1), { yPercent: 100 });
    return;
  }

  // One unit of time per service; the turn happens around every whole number
  const FROM = 0.45;
  const TURN = 0.62;
  const TOTAL = N - 0.1;
  section.classList.add('is-live');
  section.style.height = `${100 + (TOTAL - FROM) * 105}svh`;

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.5 },
    onUpdate: () => show(gsap.utils.clamp(0, N - 1, Math.floor(tl.time() + FROM))),
  });
  gsap.set(walls.slice(1), { yPercent: 101 });
  for (let i = 1; i < N; i += 1) {
    const t = i - FROM - TURN / 2;
    tl.fromTo(phone, { rotationY: 360 * (i - 1) }, { rotationY: 360 * i, duration: TURN, ease: 'power2.inOut', immediateRender: false }, t)
      .to(walls[i], { yPercent: 0, duration: TURN, ease: 'power2.inOut' }, t)
      .to(phone, { y: -22, scale: 0.94, duration: TURN / 2, ease: 'sine.out' }, t)
      .to(phone, { y: 0, scale: 1, duration: TURN / 2, ease: 'sine.in' }, t + TURN / 2);
  }
  tl.to({}, { duration: 0.001 }, TOTAL - FROM - 0.001);

  // It arrives turning, from below
  const tilt = section.querySelector('[data-tel-tilt]');
  gsap.fromTo(tilt, { yPercent: 46, rotationZ: 9 }, { yPercent: 0, rotationZ: 0, ease: 'power2.out', scrollTrigger: { trigger: section, start: 'top 80%', end: 'top top', scrub: 0.5 } });

  words.forEach((el, i) => el.addEventListener('click', () => {
    const st = tl.scrollTrigger;
    const goal = i === 0 ? 0 : i - FROM + 0.45;
    getLenis()?.scrollTo(st.start + (goal / tl.duration()) * (st.end - st.start), { duration: 1.1 });
  }));

  if (window.matchMedia('(pointer: fine)').matches) {
    const rx = gsap.quickTo(tilt, 'rotationX', { duration: 0.9, ease: 'power3.out' });
    const ry = gsap.quickTo(tilt, 'rotationY', { duration: 0.9, ease: 'power3.out' });
    section.addEventListener('pointermove', (e) => {
      // Straight while someone is using the screen, so nothing slips away under the pointer
      const using = e.target.closest('.tel-front');
      rx(using ? 0 : (0.5 - e.clientY / window.innerHeight) * 14);
      ry(using ? 0 : (e.clientX / window.innerWidth - 0.5) * 34);
    }, { passive: true });
    section.addEventListener('pointerleave', () => { rx(0); ry(0); });
  }
}
