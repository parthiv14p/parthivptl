/**
 * Audible Procedural Web Audio Studio Synthesizer:
 * - High-presence studio mix tuned cleanly through DynamicsCompressor so every
 *   click, keycap tap, card swipe, dial rotation, and chord is immediately audible
 *   on laptop, desktop, and mobile speakers.
 * - Unlocks Chrome/Safari/Firefox AudioContext synchronously on first gesture and
 *   fires immediately when ready.
 */
class StudioSfxEngine {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.lastHoverAt = 0;
    this.hoverStep = 0;
    this.unlocked = false;
    this.heardAudio = false;

    this.#bindGestureUnlock();
  }

  #bindGestureUnlock() {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      if (!this.enabled) return;
      const ctx = this.#ensureContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().then(() => {
          this.unlocked = true;
        }).catch(() => {});
      } else if (ctx && ctx.state === 'running') {
        this.unlocked = true;
      }
    };
    window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
    window.addEventListener('touchstart', unlock, { capture: true, passive: true });
    window.addEventListener('keydown', unlock, { capture: true, passive: true });
    window.addEventListener('click', unlock, { capture: true, passive: true });
  }

  toggle() {
    // If user clicks SFX button before any audio has played yet, audition chord & stay ON instead of muting!
    if (this.enabled && !this.heardAudio) {
      this.#withReadyCtx(() => {
        this.playChord();
      });
      return true;
    }

    this.enabled = !this.enabled;
    if (this.enabled) {
      this.#withReadyCtx(() => {
        this.playChord();
      });
    }
    return this.enabled;
  }

  isEnabled() {
    return this.enabled;
  }

  #ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -8;
      comp.knee.value = 12;
      comp.ratio.value = 3;
      comp.connect(this.ctx.destination);

      this.master = this.ctx.createGain();
      this.master.gain.value = 0.85;
      this.master.connect(comp);

      const len = Math.floor(this.ctx.sampleRate * 0.4);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => {
        this.unlocked = true;
      }).catch(() => {});
    } else if (this.ctx.state === 'running') {
      this.unlocked = true;
    }
    return this.ctx;
  }

  #withReadyCtx(fn) {
    if (!this.enabled) return;
    const ctx = this.#ensureContext();
    if (!ctx || !this.master) return;
    const hasGesture = !navigator.userActivation || navigator.userActivation.hasBeenActive;
    if (ctx.state === 'suspended') {
      ctx.resume().then(() => {
        this.unlocked = true;
        if (this.enabled) {
          if (hasGesture) this.heardAudio = true;
          fn(ctx);
        }
      }).catch(() => {});
      return;
    }
    this.unlocked = true;
    if (hasGesture) this.heardAudio = true;
    fn(ctx);
  }

  playTick(pitch = 720) {
    this.#withReadyCtx((ctx) => {
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(150, pitch * 0.34), now + 0.085);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.78, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.1);

      if (this.noiseBuffer) {
        const nSrc = ctx.createBufferSource();
        nSrc.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = pitch * 2.4;
        filter.Q.value = 2.1;

        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.42, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

        nSrc.connect(filter);
        filter.connect(nGain);
        nGain.connect(this.master);
        nSrc.start(now);
        nSrc.stop(now + 0.032);
      }
    });
  }

  playKey() {
    this.playTick(920);
  }

  playHover() {
    if (!this.enabled) return;
    const perfNow = performance.now();
    if (perfNow - this.lastHoverAt < 60) return;
    this.lastHoverAt = perfNow;

    this.#withReadyCtx((ctx) => {
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
      const freq = scale[this.hoverStep % scale.length];
      this.hoverStep += 1;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      harm.type = 'triangle';
      harm.frequency.setValueAtTime(freq * 2, now);

      const hGain = ctx.createGain();
      hGain.gain.setValueAtTime(0.16, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.36, now + 0.007);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

      osc.connect(gain);
      harm.connect(hGain);
      hGain.connect(gain);
      gain.connect(this.master);

      osc.start(now);
      harm.start(now);
      osc.stop(now + 0.14);
      harm.stop(now + 0.14);
    });
  }

  playSwipe() {
    this.#withReadyCtx((ctx) => {
      const now = ctx.currentTime;

      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 1.5;
        filter.frequency.setValueAtTime(340, now);
        filter.frequency.exponentialRampToValueAtTime(2200, now + 0.17);

        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.001, now);
        nGain.gain.linearRampToValueAtTime(0.55, now + 0.03);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);

        src.connect(filter);
        filter.connect(nGain);
        nGain.connect(this.master);
        src.start(now);
        src.stop(now + 0.22);
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(560, now + 0.14);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.4, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.19);
    });
  }

  playXRay(activating = true) {
    this.#withReadyCtx((ctx) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(activating ? 380 : 1040, now);
      osc.frequency.exponentialRampToValueAtTime(activating ? 1180 : 300, now + 0.24);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.45, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.32);
    });
  }

  playChord() {
    this.#withReadyCtx((ctx) => {
      const now = ctx.currentTime;
      [329.63, 493.88, 659.25, 783.99, 987.77].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.036);

        gain.gain.setValueAtTime(0.001, now + i * 0.036);
        gain.gain.linearRampToValueAtTime(0.32, now + i * 0.036 + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.036 + 0.42);

        osc.connect(gain);
        gain.connect(this.master);
        osc.start(now + i * 0.036);
        osc.stop(now + i * 0.036 + 0.44);
      });
    });
  }

  playSynthNote(freq = 523.25, wave = 'triangle', duration = 0.2, gainPeak = 0.24) {
    this.#withReadyCtx((ctx) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(freq * 4.2, now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(240, freq * 1.15), now + duration);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    });
  }
}

export const sfx = new StudioSfxEngine();
