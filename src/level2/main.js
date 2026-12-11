import { initMotionCore, wireCommonUI } from '../shared/motion-core.js';
import { mountLevel3Studio } from './choreography3d.js';

let motionEnabled = true;
let core = initMotionCore({ enabled: true });

const loadLevel3WebGL = (opts) => import('./spatial-webgl.js').then((m) => m.initSpatial3DWebGL(opts));

let studio = mountLevel3Studio(document.body, {
  lenis: core.lenis,
  enabled: true,
  skipPreloader: false,
  loadWebGL: loadLevel3WebGL,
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
  tier: 2,
  getStats: () => ({ tier: 2, ...(studio.getStats?.() || {}) }),
  getWebGLStats: () => studio.getStats?.()?.webgl || null,
  setOriginMood: (id) => studio.setOriginMood?.(id),
  triggerDragImpulse: (px) => studio.triggerDragImpulse?.(px),
};
