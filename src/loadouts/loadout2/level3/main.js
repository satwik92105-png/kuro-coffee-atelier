import { initMotionCore, wireCommonUI } from '../../../shared/motion-core.js';
import { createAudioEngine } from './audio-engine.js';
import { mountLevel3Universe } from './choreography3d.js';

let core = initMotionCore({ enabled: true });
const audio = createAudioEngine();

const loadLevel3WebGL = (opts) => import('./spatial-webgl.js').then((m) => m.initSpatialUniverseWebGL(opts));

let universe = mountLevel3Universe(document.body, {
  lenis: core.lenis,
  enabled: true,
  skipPreloader: false,
  loadWebGL: loadLevel3WebGL,
  audio,
});

const soundBtn = document.querySelector('[data-l3-sound-toggle]');
const soundLabel = soundBtn?.querySelector('.l3-sound-label');
soundBtn?.addEventListener('click', () => {
  const on = audio.toggle();
  soundBtn.classList.toggle('is-on', on);
  soundBtn.setAttribute('aria-pressed', String(on));
  if (soundLabel) soundLabel.textContent = on ? 'Sound: ON' : 'Sound: OFF';
  if (on) audio.playOriginChord(universe.getStats().activeOrigin || 'ethiopia');
});

wireCommonUI({
  getLenis: () => core.lenis,
  wrapTransition: (fn) => universe.runLiquidTransition?.(fn),
  onToggleMotion: (next) => {
    universe.unmount?.();
    core.destroy();
    core = initMotionCore({ enabled: next });
    universe = mountLevel3Universe(document.body, {
      lenis: core.lenis,
      enabled: next,
      skipPreloader: true,
      loadWebGL: loadLevel3WebGL,
      audio,
    });
  },
  onFilterRefresh: () => universe.refresh?.(),
});

// Wire Level 3 filter chips cleanly alongside shared ledger
const chips = document.querySelectorAll('.l3-chip');
const cards = document.querySelectorAll('#menu-cards-grid .l3-specimen-card');
chips.forEach((chip) => {
  chip.addEventListener('click', () => {
    const f = chip.dataset.filter;
    chips.forEach((c) => {
      const act = c === chip;
      c.classList.toggle('is-active', act);
      c.setAttribute('aria-selected', String(act));
    });
    cards.forEach((card) => {
      card.hidden = !(f === 'all' || card.dataset.category === f);
    });
    universe.refresh?.();
  });
});

window.__kuroTier = {
  tier: 3,
  getStats: () => ({ tier: 3, ...(universe.getStats?.() || {}) }),
  getWebGLStats: () => universe.getStats?.()?.webgl || null,
  setOriginMood: (id) => universe.setOriginMood?.(id, { playSound: false }),
  triggerDragImpulse: (px) => universe.triggerDragImpulse?.(px),
  toggleSound: () => soundBtn?.click(),
};
