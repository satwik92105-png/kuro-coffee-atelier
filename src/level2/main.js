import { initMotionCore, wireCommonUI } from '../shared/motion-core.js';
import { mountLevel3Universe } from './choreography3d.js';

let core = initMotionCore({ enabled: true });

const loadLevel2WebGL = (opts) => import('./spatial-webgl.js').then((m) => m.initSpatialUniverseWebGL(opts));

let universe = mountLevel3Universe(document.body, {
  lenis: core.lenis,
  enabled: true,
  skipPreloader: false,
  loadWebGL: loadLevel2WebGL,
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
      loadWebGL: loadLevel2WebGL,
    });
  },
  onFilterRefresh: () => universe.refresh?.(),
});

// Wire Level 2 filter chips cleanly alongside shared ledger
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
  tier: 2,
  getStats: () => ({ tier: 2, ...(universe.getStats?.() || {}) }),
  getWebGLStats: () => universe.getStats?.()?.webgl || null,
  setOriginMood: (id) => universe.setOriginMood?.(id),
  triggerDragImpulse: (px) => universe.triggerDragImpulse?.(px),
};
