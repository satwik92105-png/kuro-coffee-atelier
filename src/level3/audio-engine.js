// Zero-Asset Procedural Web Audio API Studio Engine for Kuro Roastery Level 3
const ORIGIN_PITCH = {
  ethiopia: { root: 146.83, fifth: 220.0, chime: [587.33, 880.0] },   // D3 / D5-A5
  colombia: { root: 130.81, fifth: 196.0, chime: [523.25, 783.99] },  // C3 / C5-G5
  geisha: { root: 164.81, fifth: 246.94, chime: [659.25, 987.77] },   // E3 / E5-B5
};

export function createAudioEngine() {
  let ctx = null;
  let master = null;
  let ambientOscA = null;
  let ambientOscB = null;
  let ambientGain = null;
  let noiseBuf = null;
  let enabled = false;
  let unlocked = false;
  let activeOrigin = 'ethiopia';
  let lastHoverAt = 0;

  const ensureContext = () => {
    if (ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      ctx = new AudioCtx();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.ratio.value = 4;
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(comp);
      comp.connect(ctx.destination);

      // Synthesize a short pink-ish noise buffer once for silky filtered whooshes
      const len = Math.floor(ctx.sampleRate * 1.2);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.95 * b2 + w * 0.048;
        data[i] = (b0 + b1 + b2 + w * 0.018) * 0.45;
      }

      // Warm subtle room chord drone
      const cfg = ORIGIN_PITCH[activeOrigin] || ORIGIN_PITCH.ethiopia;
      ambientGain = ctx.createGain();
      ambientGain.gain.value = 0.0;
      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 420;

      ambientOscA = ctx.createOscillator();
      ambientOscA.type = 'sine';
      ambientOscA.frequency.value = cfg.root;

      ambientOscB = ctx.createOscillator();
      ambientOscB.type = 'triangle';
      ambientOscB.frequency.value = cfg.fifth;

      const oscBGain = ctx.createGain();
      oscBGain.gain.value = 0.25;

      ambientOscA.connect(droneFilter);
      ambientOscB.connect(oscBGain);
      oscBGain.connect(droneFilter);
      droneFilter.connect(ambientGain);
      ambientGain.connect(master);

      ambientOscA.start();
      ambientOscB.start();
      unlocked = true;
      return true;
    } catch {
      return false;
    }
  };

  const setEnabled = (next) => {
    enabled = Boolean(next);
    if (enabled && ensureContext()) {
      ctx.resume?.().catch(() => {});
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(0.45, now, 0.08);
      ambientGain.gain.cancelScheduledValues(now);
      ambientGain.gain.setTargetAtTime(0.055, now, 0.25);
    } else if (ctx && master) {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(0.0, now, 0.06);
      ambientGain.gain.cancelScheduledValues(now);
      ambientGain.gain.setTargetAtTime(0.0, now, 0.06);
    }
    return enabled;
  };

  const playHover = (pitchMult = 1.0) => {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const t = performance.now();
    if (t - lastHoverAt < 55) return;
    lastHoverAt = t;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const baseFreq = (ORIGIN_PITCH[activeOrigin]?.chime[0] || 587) * pitchMult;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.12, now + 0.06);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.06, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.12);
  };

  const playOriginChord = (originId) => {
    activeOrigin = ORIGIN_PITCH[originId] ? originId : 'ethiopia';
    const cfg = ORIGIN_PITCH[activeOrigin];
    if (!ctx || !ambientOscA || !ambientOscB) return;

    const now = ctx.currentTime;
    ambientOscA.frequency.setTargetAtTime(cfg.root, now, 0.35);
    ambientOscB.frequency.setTargetAtTime(cfg.fifth, now, 0.35);

    if (!enabled || ctx.state !== 'running') return;
    cfg.chime.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      const t0 = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.085 / (i + 1), t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45);
      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + 0.48);
    });
  };

  const playWhoosh = () => {
    if (!enabled || !ctx || ctx.state !== 'running' || !noiseBuf) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(140, now);
    filter.frequency.exponentialRampToValueAtTime(680, now + 0.28);
    filter.frequency.exponentialRampToValueAtTime(110, now + 0.65);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.16);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(now);
    src.stop(now + 0.75);
  };

  const playShockwavePulse = () => {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const cfg = ORIGIN_PITCH[activeOrigin] || ORIGIN_PITCH.ethiopia;
    [cfg.root, cfg.chime[0], cfg.chime[1]].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      const t0 = now + i * 0.03;
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * (i === 0 ? 0.5 : 1.015), t0 + 0.55);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.14 : 0.045, t0 + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.65);
      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + 0.68);
    });
  };

  return {
    toggle: () => setEnabled(!enabled),
    setEnabled,
    playHover,
    playOriginChord,
    playWhoosh,
    playShockwavePulse,
    getStats: () => ({
      supported: Boolean(window.AudioContext || window.webkitAudioContext),
      enabled,
      unlocked,
      state: ctx?.state || 'idle',
      activeOrigin,
    }),
    destroy: () => {
      try {
        ambientOscA?.stop();
        ambientOscB?.stop();
        ctx?.close?.();
      } catch {}
      ctx = null;
    },
  };
}
