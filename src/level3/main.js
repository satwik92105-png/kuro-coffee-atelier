import { initMotionCore, wireCommonUI } from '../shared/motion-core.js';
import { createAudioEngine } from './audio-engine.js';
import { mountLevel3Studio } from './choreography3d.js';

let motionEnabled = true;
let core = initMotionCore({ enabled: true });
const audio = createAudioEngine();

const loadLevel3WebGL = (opts) => import('./spatial-webgl.js').then((m) => m.initSpatial3DWebGL(opts));

let studio = mountLevel3Studio(document.body, {
  lenis: core.lenis,
  enabled: true,
  skipPreloader: false,
  loadWebGL: loadLevel3WebGL,
  audio,
});

// Wire Sound Waveform Toggle
const soundBtn = document.querySelector('[data-l3-sound-toggle]');
const soundLabel = soundBtn?.querySelector('.l3-sound-label');
soundBtn?.addEventListener('click', () => {
  const on = audio.toggle();
  soundBtn.classList.toggle('is-on', on);
  soundBtn.setAttribute('aria-pressed', String(on));
  if (soundLabel) soundLabel.textContent = on ? 'Sound: ON' : 'Sound: OFF';
  if (on) audio.playOriginChord(studio.getStats().activeOrigin || 'ethiopia');
});

wireCommonUI({
  getLenis: () => core.lenis,
  wrapTransition: (fn) => studio.runLiquidTransition?.(fn),
  onToggleMotion: (next) => {
    motionEnabled = next;
    studio.unmount?.();
    core.destroy();
    core = initMotionCore({ enabled: next });
    studio = mountLevel3Studio(document.body, {
      lenis: core.lenis,
      enabled: next,
      skipPreloader: true,
      loadWebGL: loadLevel3WebGL,
      audio,
    });
  },
  onFilterRefresh: () => studio.refresh?.(),
});

document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', (e) => {
    const id = anchor.getAttribute('href');
    if (!id || id === '#') return;
    const ch = Number(anchor.dataset.jumpChapter || 0);
    const y = ch && studio.getJumpTarget ? studio.getJumpTarget(ch) : null;
    if (core.lenis && typeof y === 'number') {
      e.preventDefault();
      core.lenis.scrollTo(y, { duration: 1.25 });
      return;
    }
    const el = document.querySelector(id);
    if (el && core.lenis) {
      e.preventDefault();
      core.lenis.scrollTo(el, { offset: -20 });
    }
  });
});

window.__kuroTier = {
  tier: 3,
  getStats: () => ({ tier: 3, ...(studio.getStats?.() || {}) }),
  getWebGLStats: () => studio.getStats?.()?.webgl || null,
  setOriginMood: (id) => studio.setOriginMood?.(id, { playSound: false }),
  triggerDragImpulse: (px) => studio.triggerDragImpulse?.(px),
  triggerShockwave: () => studio.triggerShockwave?.(),
  toggleSound: () => soundBtn?.click(),
};
