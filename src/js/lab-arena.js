import { sfx } from './sfx.js';

const PARTICLE_COUNT = 360;
const PALETTE = ['#fec504', '#f7f5ee', '#38bdf8', '#ffd84d'];

const LEAD_FREQS = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 880.0, 783.99];
const CHORD_FREQS = [329.63, 329.63, 392.0, 392.0, 440.0, 440.0, 392.0, 329.63];
const BASS_FREQS = [130.81, 130.81, 146.83, 146.83, 164.81, 164.81, 146.83, 130.81];

const SEQ_TRACKS = ['LEAD', 'CHORD', 'BASS', 'PERC'];
const SEQ_PRESETS = {
  pulse: [
    [1, 0, 1, 0, 1, 1, 0, 1],
    [1, 0, 0, 1, 0, 0, 1, 0],
    [1, 0, 0, 0, 1, 0, 1, 0],
    [0, 1, 0, 1, 0, 1, 0, 1],
  ],
  ambient: [
    [1, 0, 0, 1, 0, 1, 0, 0],
    [0, 1, 0, 0, 1, 0, 0, 1],
    [1, 0, 0, 0, 1, 0, 0, 0],
    [0, 0, 1, 0, 0, 0, 1, 0],
  ],
  clear: [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
  ],
};

/**
 * Multi-Activity Interactive Studio Lab for Page 08 (#lab):
 * - 01 // Particle Morph: 360 typed-array particles sampling live typography + force fields
 * - 02 // Gravity Orbits: Click/tap anywhere to spawn glowing gravitational wells
 * - 03 // Beat Synth: 8x4 Web Audio step sequencer + reactive canvas shockwave visualizer
 */
export function initLabArena() {
  const stage = document.querySelector('[data-kinetic-stage]');
  const canvas = document.querySelector('[data-lab-canvas]');
  const shell = document.querySelector('[data-lab-canvas-shell]');
  if (!stage || !canvas || !shell) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const telemetryEl = document.querySelector('[data-lab-telemetry]');
  const modeStatusEl = document.querySelector('[data-lab-mode-status]');
  const hintEl = document.querySelector('[data-lab-hint]');
  const customInput = document.querySelector('[data-lab-custom-word]');
  const seqOverlay = document.querySelector('[data-seq-panel]');
  const seqGridEl = document.querySelector('[data-seq-grid]');
  const wellCounterEl = document.querySelector('[data-orbit-counter]');

  const tabs = Array.from(stage.querySelectorAll('[data-lab-tab]'));
  const panels = Array.from(stage.querySelectorAll('[data-lab-panel]'));
  const physicsBtns = Array.from(stage.querySelectorAll('[data-physics-mode]'));
  const wordBtns = Array.from(stage.querySelectorAll('[data-word-choice]'));
  const orbitPresetBtns = Array.from(stage.querySelectorAll('[data-orbit-preset]'));
  const orbitAddBtn = stage.querySelector('[data-orbit-add]');
  const orbitClearBtn = stage.querySelector('[data-orbit-clear]');
  const synthToggleBtn = stage.querySelector('[data-synth-toggle]');
  const synthPresetBtns = Array.from(stage.querySelectorAll('[data-synth-preset]'));
  const synthBpmBtn = stage.querySelector('[data-synth-bpm]');

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Preallocated particle typed arrays for zero-GC 120fps motion
  const px = new Float32Array(PARTICLE_COUNT);
  const py = new Float32Array(PARTICLE_COUNT);
  const vx = new Float32Array(PARTICLE_COUNT);
  const vy = new Float32Array(PARTICLE_COUNT);
  const tx = new Float32Array(PARTICLE_COUNT);
  const ty = new Float32Array(PARTICLE_COUNT);
  const pSize = new Float32Array(PARTICLE_COUNT);
  const pColor = new Uint8Array(PARTICLE_COUNT);

  let width = Math.max(280, shell.clientWidth || 720);
  let height = Math.max(220, shell.clientHeight || 340);
  let dpr = Math.min(2, window.devicePixelRatio || 1);

  let activity = 'morph'; // 'morph' | 'orbit' | 'synth'
  let physicsMode = 'wave'; // 'wave' | 'repel' | 'vortex'
  let currentWord = 'PARTHIV';

  let pointerActive = false;
  let ptrX = width * 0.5;
  let ptrY = height * 0.5;

  const shockwaves = [];
  const wells = [];

  // Sequencer state
  const grid = SEQ_PRESETS.pulse.map((row) => [...row]);
  const cellButtons = [];
  const bpmChoices = [96, 118, 136];
  let bpmIdx = 1;
  let synthPlaying = true;
  let currentStep = -1;
  let synthTimerId = null;

  // Pause background loop offscreen or when tab hidden
  let isStageVisible = true;
  let isTabHidden = document.hidden;
  let rafId = null;

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    pSize[i] = 1.65 + (i % 4) * 0.6;
    pColor[i] = i % 11 === 0 ? 2 : i % 3 === 0 ? 1 : 0;
  }

  function resizeCanvas() {
    width = Math.max(280, shell.clientWidth || 720);
    height = Math.max(220, shell.clientHeight || 340);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (activity === 'morph') {
      sampleWordTargets(currentWord, true);
    } else if (activity === 'orbit') {
      if (!wells.length) loadOrbitPreset('binary');
      else launchOrbitalMotion();
    } else {
      scatterAmbientTargets(true);
    }

    if (prefersReduced.matches) renderSingleFrame();
  }

  const ro = new ResizeObserver(() => resizeCanvas());
  ro.observe(shell);

  function sampleWordTargets(rawWord, snap = false) {
    const clean = (rawWord || 'PARTHIV').toUpperCase().replace(/[^A-Z0-9.+ -]/g, '').slice(0, 12) || 'PARTHIV';
    currentWord = clean;

    const off = document.createElement('canvas');
    off.width = width;
    off.height = height;
    const octx = off.getContext('2d');
    if (!octx) return;

    const maxChars = Math.max(4, clean.length);
    const fontSize = Math.min(
      height * 0.56,
      (width * 0.86) / (maxChars * 0.62)
    );
    octx.clearRect(0, 0, width, height);
    octx.fillStyle = '#ffffff';
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.font = `900 ${Math.round(fontSize)}px "Archivo Black", "Arial Black", sans-serif`;
    octx.fillText(clean, width * 0.5, height * 0.52);

    const img = octx.getImageData(0, 0, width, height).data;
    const points = [];
    const step = Math.max(4, Math.floor(Math.sqrt((width * height) / 1400)));

    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        if (img[(y * width + x) * 4 + 3] > 128) {
          points.push([x, y]);
        }
      }
    }

    if (!points.length) {
      scatterAmbientTargets(snap);
      return;
    }

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const sampleIdx = Math.floor((i * points.length) / PARTICLE_COUNT) % points.length;
      const targetPt = points[sampleIdx];
      tx[i] = targetPt[0] + ((i % 5) - 2) * 0.85;
      ty[i] = targetPt[1] + (((i >> 2) % 5) - 2) * 0.85;
      if (snap || prefersReduced.matches) {
        px[i] = tx[i];
        py[i] = ty[i];
        vx[i] = 0;
        vy[i] = 0;
      }
    }

    if (prefersReduced.matches) renderSingleFrame();
  }

  function scatterAmbientTargets(snap = false) {
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const angle = (i / PARTICLE_COUNT) * Math.PI * 2;
      const ringFactor = 0.24 + ((i * 19) % 23) * 0.025;
      tx[i] = width * 0.5 + Math.cos(angle * 3.1) * width * 0.4 * ringFactor;
      ty[i] = height * 0.5 + Math.sin(angle * 2.3) * height * 0.42 * ringFactor;
      if (snap || prefersReduced.matches) {
        px[i] = tx[i];
        py[i] = ty[i];
        vx[i] = 0;
        vy[i] = 0;
      }
    }
  }

  function launchOrbitalMotion() {
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const angle = (i / PARTICLE_COUNT) * Math.PI * 6;
      const well = wells[i % Math.max(1, wells.length)] || { x: width * 0.5, y: height * 0.5 };
      const radius = 26 + (i % 14) * 9;
      px[i] = well.x + Math.cos(angle) * radius * 1.15;
      py[i] = well.y + Math.sin(angle) * radius * 0.85;
      vx[i] = -Math.sin(angle) * 2.25;
      vy[i] = Math.cos(angle) * 2.25;
    }
  }

  function loadOrbitPreset(preset) {
    wells.length = 0;
    if (preset === 'trinity') {
      wells.push(
        { x: width * 0.3, y: height * 0.52, mass: 1250, hue: '#fec504' },
        { x: width * 0.54, y: height * 0.28, mass: 1100, hue: '#38bdf8' },
        { x: width * 0.68, y: height * 0.66, mass: 1200, hue: '#fec504' }
      );
    } else {
      wells.push(
        { x: width * 0.34, y: height * 0.5, mass: 1350, hue: '#fec504' },
        { x: width * 0.66, y: height * 0.5, mass: 1350, hue: '#38bdf8' }
      );
    }

    ctx.clearRect(0, 0, width, height);
    launchOrbitalMotion();
    updateOrbitCounter();
    if (prefersReduced.matches) renderSingleFrame();
  }

  function addWell(x, y) {
    if (wells.length >= 7) wells.shift();
    wells.push({
      x,
      y,
      mass: 1150 + Math.random() * 550,
      hue: wells.length % 2 === 0 ? '#fec504' : '#38bdf8',
    });
    shockwaves.push({ x, y, r: 8, maxR: 92, alpha: 0.9, color: '#fec504' });
    updateOrbitCounter();
    if (telemetryEl) {
      telemetryEl.textContent = `GRAVITY WELLS: ${String(wells.length).padStart(2, '0')} // ORBITAL DRIFT ACTIVE`;
    }
  }

  function updateOrbitCounter() {
    if (wellCounterEl) {
      wellCounterEl.textContent = `ACTIVE WELLS: ${String(wells.length).padStart(2, '0')} // CLICK CANVAS TO SPAWN`;
    }
  }

  function buildSequencerGrid() {
    if (!seqGridEl) return;
    seqGridEl.innerHTML = '';
    cellButtons.length = 0;

    for (let r = 0; r < 4; r++) {
      const label = document.createElement('span');
      label.className = 'lab-seq-track-label';
      label.textContent = SEQ_TRACKS[r];
      seqGridEl.appendChild(label);

      cellButtons[r] = [];
      for (let c = 0; c < 8; c++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'lab-seq-cell';
        btn.dataset.voice = String(r);
        btn.setAttribute('aria-label', `${SEQ_TRACKS[r]} step ${c + 1}`);
        btn.setAttribute('aria-pressed', String(Boolean(grid[r][c])));
        btn.classList.toggle('is-on', Boolean(grid[r][c]));

        btn.addEventListener('click', () => {
          grid[r][c] = grid[r][c] ? 0 : 1;
          btn.classList.toggle('is-on', Boolean(grid[r][c]));
          btn.setAttribute('aria-pressed', String(Boolean(grid[r][c])));
          triggerStepAudio(r, c, true);
        });

        cellButtons[r][c] = btn;
        seqGridEl.appendChild(btn);
      }
    }
  }

  function triggerStepAudio(row, col, fromDirectClick = false) {
    if (!grid[row]?.[col] && !fromDirectClick) return;
    const isAudible = !fromDirectClick || grid[row][col] === 1;
    if (!isAudible) {
      sfx.playTick(420);
      return;
    }

    if (row === 0) sfx.playSynthNote(LEAD_FREQS[col], 'triangle', 0.22, 0.24);
    else if (row === 1) sfx.playSynthNote(CHORD_FREQS[col], 'sine', 0.28, 0.2);
    else if (row === 2) sfx.playSynthNote(BASS_FREQS[col], 'sawtooth', 0.24, 0.16);
    else sfx.playTick(840 + (col % 2) * 180);
  }

  function advanceSequencerStep() {
    if (activity !== 'synth' || !synthPlaying || !isStageVisible || isTabHidden) return;

    const bpm = bpmChoices[bpmIdx];
    const prevCol = currentStep;
    currentStep = (currentStep + 1) % 8;

    for (let r = 0; r < 4; r++) {
      if (prevCol >= 0) cellButtons[r]?.[prevCol]?.classList.remove('is-step');
      cellButtons[r]?.[currentStep]?.classList.add('is-step');

      if (grid[r][currentStep]) {
        triggerStepAudio(r, currentStep);
        const cx = ((currentStep + 0.5) / 8) * width;
        const cy = ((r + 0.65) / 4.2) * height;
        shockwaves.push({
          x: cx,
          y: cy,
          r: 12,
          maxR: prefersReduced.matches ? 72 : 140,
          alpha: 0.78,
          color: r === 1 ? '#38bdf8' : r === 2 ? '#f7f5ee' : '#fec504',
        });
      }
    }

    if (telemetryEl && activity === 'synth') {
      telemetryEl.textContent = `SEQ STEP: 0${currentStep + 1}/08 // ${bpm} BPM`;
    }

    if (prefersReduced.matches) renderSingleFrame();
  }

  function syncSynthClock() {
    if (synthTimerId) {
      clearInterval(synthTimerId);
      synthTimerId = null;
    }
    if (activity === 'synth' && synthPlaying && isStageVisible && !isTabHidden) {
      const stepMs = Math.round((60 / bpmChoices[bpmIdx] / 2) * 1000);
      advanceSequencerStep();
      synthTimerId = setInterval(advanceSequencerStep, stepMs);
    }
  }

  function triggerShockwave(x, y, color = '#fec504', maxR = 170) {
    shockwaves.push({ x, y, r: 8, maxR, alpha: 0.95, color });
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const dx = px[i] - x;
      const dy = py[i] - y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < maxR) {
        const push = (1 - dist / maxR) * 11;
        vx[i] += (dx / dist) * push;
        vy[i] += (dy / dist) * push;
      }
    }
  }

  function stepSimulation(now) {
    const isReduced = prefersReduced.matches;

    // 1. Background fade / crisp clear
    if (activity === 'orbit' && !isReduced) {
      ctx.fillStyle = 'rgba(6, 6, 9, 0.24)';
      ctx.fillRect(0, 0, width, height);
    } else {
      ctx.clearRect(0, 0, width, height);
    }

    // 2. Draw Orbit Wells + faint harmonic orbital guides
    if (activity === 'orbit') {
      for (const w of wells) {
        ctx.strokeStyle = w.hue === '#38bdf8' ? 'rgba(56, 189, 248, 0.14)' : 'rgba(254, 197, 4, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(w.x, w.y, 64, 48, 0, 0, Math.PI * 2);
        ctx.stroke();

        const pulse = isReduced ? 8 : 8 + Math.sin(now * 0.005) * 2.5;
        const grad = ctx.createRadialGradient(w.x, w.y, 1, w.x, w.y, pulse * 3.4);
        grad.addColorStop(0, w.hue);
        grad.addColorStop(0.35, w.hue === '#38bdf8' ? 'rgba(56, 189, 248, 0.35)' : 'rgba(254, 197, 4, 0.38)');
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(w.x, w.y, pulse * 3.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#f7f5ee';
        ctx.beginPath();
        ctx.arc(w.x, w.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. Update & draw Particles
    const interactR = 138;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      let ax = 0;
      let ay = 0;

      if (!isReduced) {
        if (activity === 'morph') {
          ax += (tx[i] - px[i]) * 0.088;
          ay += (ty[i] - py[i]) * 0.088;

          if (pointerActive) {
            const dx = ptrX - px[i];
            const dy = ptrY - py[i];
            const dist = Math.hypot(dx, dy) || 1;
            if (dist < interactR) {
              const force = 1 - dist / interactR;
              if (physicsMode === 'wave') {
                ay += Math.sin(px[i] * 0.04 + now * 0.01) * force * 3.2 - force * 2.1;
                ax += (dx / dist) * force * 0.4;
              } else if (physicsMode === 'repel') {
                ax -= (dx / dist) * force * 5.8;
                ay -= (dy / dist) * force * 5.8;
              } else if (physicsMode === 'vortex') {
                const angle = Math.atan2(dy, dx) + Math.PI * 0.52;
                ax += Math.cos(angle) * force * 5.2;
                ay += Math.sin(angle) * force * 5.2;
              }
            }
          }

          vx[i] = (vx[i] + ax) * 0.78;
          vy[i] = (vy[i] + ay) * 0.78;
        } else if (activity === 'orbit') {
          for (const w of wells) {
            const dx = w.x - px[i];
            const dy = w.y - py[i];
            const distSq = Math.max(260, dx * dx + dy * dy);
            const dist = Math.sqrt(distSq);
            const pull = Math.min(0.65, (w.mass / distSq) * 0.42);
            ax += (dx / dist) * pull - (dy / dist) * 0.04;
            ay += (dy / dist) * pull + (dx / dist) * 0.04;
          }

          if (pointerActive) {
            const dx = ptrX - px[i];
            const dy = ptrY - py[i];
            const dist = Math.hypot(dx, dy) || 1;
            if (dist < 130) {
              const push = (1 - dist / 130) * 0.5;
              ax += (dx / dist) * push;
              ay += (dy / dist) * push;
            }
          }

          vx[i] = Math.max(-7.5, Math.min(7.5, (vx[i] + ax) * 0.992));
          vy[i] = Math.max(-7.5, Math.min(7.5, (vy[i] + ay) * 0.992));
        } else {
          // Synth background constellation drift
          ax += (tx[i] - px[i]) * 0.025 + Math.cos(now * 0.0014 + i) * 0.06;
          ay += (ty[i] - py[i]) * 0.025 + Math.sin(now * 0.0018 + i) * 0.06;
          vx[i] = (vx[i] + ax) * 0.86;
          vy[i] = (vy[i] + ay) * 0.86;
        }

        px[i] += vx[i];
        py[i] += vy[i];

        if (activity === 'orbit') {
          if (px[i] < 0) px[i] += width;
          if (px[i] > width) px[i] -= width;
          if (py[i] < 0) py[i] += height;
          if (py[i] > height) py[i] -= height;
        }
      }

      ctx.fillStyle = PALETTE[pColor[i]];
      ctx.beginPath();
      ctx.arc(px[i], py[i], pSize[i], 0, Math.PI * 2);
      ctx.fill();

      // Delicate vector filaments linking particles near cursor in morph mode
      if (!isReduced && activity === 'morph' && pointerActive && i % 2 === 0) {
        const dx = ptrX - px[i];
        const dy = ptrY - py[i];
        const dist = Math.hypot(dx, dy);
        if (dist < 105) {
          ctx.strokeStyle = `rgba(254, 197, 4, ${((1 - dist / 105) * 0.28).toFixed(3)})`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(px[i], py[i]);
          ctx.lineTo(ptrX, ptrY);
          ctx.stroke();
        }
      }
    }

    // 4. Render radial shockwaves
    for (let s = shockwaves.length - 1; s >= 0; s--) {
      const wave = shockwaves[s];
      wave.r += isReduced ? 28 : (wave.maxR - wave.r) * 0.14 + 1.8;
      wave.alpha *= isReduced ? 0.65 : 0.91;
      if (wave.alpha < 0.04 || wave.r >= wave.maxR) {
        shockwaves.splice(s, 1);
        continue;
      }
      ctx.strokeStyle = wave.color;
      ctx.globalAlpha = wave.alpha;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function renderSingleFrame() {
    stepSimulation(performance.now());
  }

  function loop(now) {
    rafId = null;
    if (!shouldRunLoop()) return;
    stepSimulation(now);
    rafId = requestAnimationFrame(loop);
  }

  function shouldRunLoop() {
    return isStageVisible && !isTabHidden && !prefersReduced.matches;
  }

  function syncLoopState() {
    if (shouldRunLoop()) {
      if (!rafId) rafId = requestAnimationFrame(loop);
    } else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    syncSynthClock();
  }

  function switchActivity(nextActivity, focusTab = false) {
    if (!['morph', 'orbit', 'synth'].includes(nextActivity)) return;
    activity = nextActivity;
    stage.dataset.labActivity = activity;
    shockwaves.length = 0;
    ctx.clearRect(0, 0, width, height);

    tabs.forEach((tab) => {
      const active = tab.dataset.labTab === activity;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.setAttribute('tabindex', active ? '0' : '-1');
      if (active && focusTab) tab.focus();
    });

    panels.forEach((panel) => {
      const active = panel.dataset.labPanel === activity;
      panel.hidden = !active;
    });

    if (seqOverlay) {
      seqOverlay.hidden = activity !== 'synth';
    }

    if (activity === 'morph') {
      sampleWordTargets(currentWord, prefersReduced.matches);
      if (telemetryEl) telemetryEl.textContent = `MODE: PARTICLE MORPH // WORD: ${currentWord}`;
      if (modeStatusEl) modeStatusEl.textContent = 'INTERACTIVE CANVAS';
      if (hintEl) hintEl.textContent = 'GLIDE OR DRAG ACROSS THE PARTICLE FIELD · CLICK OR TAP FOR RADIAL SHOCKWAVE';
    } else if (activity === 'orbit') {
      if (!wells.length) loadOrbitPreset('binary');
      else launchOrbitalMotion();
      if (telemetryEl) telemetryEl.textContent = `GRAVITY WELLS: ${String(wells.length).padStart(2, '0')} // ORBITAL DRIFT ACTIVE`;
      if (modeStatusEl) modeStatusEl.textContent = 'GRAVITY SIMULATION';
      if (hintEl) hintEl.textContent = 'CLICK OR TAP ANYWHERE INSIDE THE ARENA TO SPAWN A NEW GRAVITATIONAL STAR';
    } else {
      scatterAmbientTargets(true);
      if (telemetryEl) telemetryEl.textContent = `SEQ STEP: LIVE // ${bpmChoices[bpmIdx]} BPM`;
      if (modeStatusEl) modeStatusEl.textContent = 'WEB AUDIO SEQUENCER';
      if (hintEl) hintEl.textContent = 'TOGGLE ANY GRID CELL TO COMPOSE A LIVE CHORD & PERCUSSION GROOVE';
    }

    syncSynthClock();
    sfx.playTick(activity === 'morph' ? 620 : activity === 'orbit' ? 740 : 860);
    if (prefersReduced.matches) renderSingleFrame();
  }

  // Tablist clicks + accessible Left/Right/Home/End keyboard navigation
  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => {
      switchActivity(tab.dataset.labTab || 'morph', false);
    });

    tab.addEventListener('keydown', (e) => {
      let targetIdx = null;
      if (e.key === 'ArrowRight') targetIdx = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') targetIdx = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') targetIdx = 0;
      else if (e.key === 'End') targetIdx = tabs.length - 1;

      if (targetIdx !== null) {
        e.preventDefault();
        const next = tabs[targetIdx];
        switchActivity(next.dataset.labTab || 'morph', true);
      }
    });
  });

  // Activity 01 controls
  physicsBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      physicsMode = btn.dataset.physicsMode || 'wave';
      physicsBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      sfx.playTick(680);
      triggerShockwave(width * 0.5, height * 0.5, '#fec504', 180);
      if (prefersReduced.matches) renderSingleFrame();
    });
  });

  wordBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const w = btn.dataset.wordChoice || 'PARTHIV';
      if (customInput) customInput.value = '';
      wordBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      sfx.playChord();
      sampleWordTargets(w);
      triggerShockwave(width * 0.5, height * 0.5, '#38bdf8', 190);
      if (prefersReduced.matches) renderSingleFrame();
      if (telemetryEl) telemetryEl.textContent = `MODE: PARTICLE MORPH // WORD: ${currentWord}`;
    });
  });

  customInput?.addEventListener('input', () => {
    const val = customInput.value.trim();
    if (val) {
      wordBtns.forEach((b) => {
        b.classList.remove('is-active');
        b.setAttribute('aria-pressed', 'false');
      });
      sampleWordTargets(val);
    } else if (wordBtns[0]) {
      wordBtns[0].classList.add('is-active');
      wordBtns[0].setAttribute('aria-pressed', 'true');
      sampleWordTargets(wordBtns[0].dataset.wordChoice || 'PARTHIV');
    }
    if (telemetryEl) telemetryEl.textContent = `MODE: PARTICLE MORPH // WORD: ${currentWord}`;
  });

  // Activity 02 controls
  orbitPresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = btn.dataset.orbitPreset || 'binary';
      orbitPresetBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      sfx.playTick(760);
      loadOrbitPreset(preset);
    });
  });

  orbitAddBtn?.addEventListener('click', () => {
    sfx.playTick(820);
    addWell(width * (0.2 + Math.random() * 0.6), height * (0.2 + Math.random() * 0.6));
    if (prefersReduced.matches) renderSingleFrame();
  });

  orbitClearBtn?.addEventListener('click', () => {
    wells.length = 0;
    ctx.clearRect(0, 0, width, height);
    updateOrbitCounter();
    sfx.playTick(480);
    if (prefersReduced.matches) renderSingleFrame();
  });

  // Activity 03 controls
  synthToggleBtn?.addEventListener('click', () => {
    synthPlaying = !synthPlaying;
    synthToggleBtn.classList.toggle('is-active', synthPlaying);
    synthToggleBtn.setAttribute('aria-pressed', String(synthPlaying));
    synthToggleBtn.textContent = synthPlaying ? 'Pause Pulse' : 'Play Pulse';
    syncSynthClock();
    sfx.playTick(synthPlaying ? 780 : 480);
  });

  synthPresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.synthPreset || 'pulse';
      const pattern = SEQ_PRESETS[key] || SEQ_PRESETS.pulse;
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 8; c++) {
          grid[r][c] = pattern[r][c];
          const cell = cellButtons[r]?.[c];
          if (cell) {
            cell.classList.toggle('is-on', Boolean(grid[r][c]));
            cell.setAttribute('aria-pressed', String(Boolean(grid[r][c])));
          }
        }
      }
      synthPresetBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      sfx.playChord();
    });
  });

  synthBpmBtn?.addEventListener('click', () => {
    bpmIdx = (bpmIdx + 1) % bpmChoices.length;
    const bpm = bpmChoices[bpmIdx];
    synthBpmBtn.textContent = `TEMPO: ${bpm} BPM`;
    if (telemetryEl && activity === 'synth') {
      telemetryEl.textContent = `SEQ STEP: 0${Math.max(1, currentStep + 1)}/08 // ${bpm} BPM`;
    }
    syncSynthClock();
    sfx.playTick(720);
  });

  // Canvas pointer & tap interactions
  const updatePointer = (e) => {
    const rect = canvas.getBoundingClientRect();
    ptrX = e.clientX - rect.left;
    ptrY = e.clientY - rect.top;
    pointerActive = true;
  };

  canvas.addEventListener('pointerenter', updatePointer, { passive: true });
  canvas.addEventListener('pointermove', updatePointer, { passive: true });
  canvas.addEventListener('pointerleave', () => {
    pointerActive = false;
  });

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    ptrX = x;
    ptrY = y;
    pointerActive = true;

    if (activity === 'morph') {
      sfx.playChord();
      triggerShockwave(x, y, '#fec504', 210);
    } else if (activity === 'orbit') {
      sfx.playTick(780);
      addWell(x, y);
    }
    if (prefersReduced.matches) renderSingleFrame();
  });

  // Pause & resume automatically on visibility / offscreen state
  const io = new IntersectionObserver(
    (entries) => {
      isStageVisible = entries.some((entry) => entry.isIntersecting);
      syncLoopState();
    },
    { rootMargin: '120px' }
  );
  io.observe(stage);

  document.addEventListener('visibilitychange', () => {
    isTabHidden = document.hidden;
    syncLoopState();
  });

  prefersReduced.addEventListener('change', () => {
    syncLoopState();
    if (prefersReduced.matches) renderSingleFrame();
  });

  // Initial setup
  buildSequencerGrid();
  resizeCanvas();
  loadOrbitPreset('binary');
  switchActivity('morph');
}
